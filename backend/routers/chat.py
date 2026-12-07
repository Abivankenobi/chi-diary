from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
import uuid
from sqlalchemy import func
from backend.auth_util import get_current_user
from backend.database import SessionLocal
from backend.models_orm import Conversation, Message, CharacterPreference
from backend.characters import CHARACTERS
from backend.policy.enforcement import process_teen_message_with_enforcement
from backend.gamification import record_study_activity
from backend.utils import now_iso

router = APIRouter(prefix="/api/chat", tags=["chat"])

class ChatMessageRequest(BaseModel):
    message: str
    conversationId: Optional[str] = None
    characterId: Optional[str] = None
    subject: Optional[str] = None
    lessonContext: Optional[Dict[str, Any]] = None


def _resolve_character_id(db, user_id: str, requested_char: Optional[str] = None) -> str:
    if requested_char and requested_char in CHARACTERS:
        return requested_char
    pref = db.query(CharacterPreference).filter_by(userId=user_id).first()
    if pref and pref.characterId in CHARACTERS:
        return pref.characterId
    return 'moss'


@router.get("")
def get_chat_history(request: Request, conversationId: Optional[str] = None, subject: Optional[str] = None):
    user = get_current_user(request)
    now = now_iso()
    clean_subj = " ".join((subject or "").split()) or None

    with SessionLocal() as db:
        preferred_char = _resolve_character_id(db, user['id'])
        conv_id = conversationId
        conv = None
        if conv_id:
            conv = db.query(Conversation).filter_by(id=conv_id, userId=user['id']).first()
            if not conv or (clean_subj and (conv.subject or "").strip().lower() != clean_subj.lower()):
                conv_id = None
                conv = None

        if not conv_id:
            q = db.query(Conversation).filter_by(userId=user['id'])
            if clean_subj:
                q = q.filter(func.lower(Conversation.subject) == clean_subj.lower())
            conv = q.order_by(Conversation.updatedAt.desc()).first()
            if not conv:
                conv_id = f"conv-{uuid.uuid4()}"
                conv = Conversation(
                    id=conv_id,
                    userId=user['id'],
                    characterId=preferred_char,
                    subject=clean_subj,
                    createdAt=now,
                    updatedAt=now
                )
                db.add(conv)
                db.commit()
            else:
                conv_id = conv.id

        msgs = db.query(Message).filter_by(conversationId=conv_id).order_by(Message.createdAt.asc()).all()
        messages = [m.to_dict() for m in msgs]
        active_char = preferred_char if preferred_char in CHARACTERS else (conv.characterId if conv else 'moss')

    return {"conversationId": conv_id, "subject": clean_subj, "characterId": active_char, "messages": messages}

@router.post("")
def send_chat_message(req: ChatMessageRequest, request: Request):
    user = get_current_user(request)
    if not req.message or not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    now = now_iso()
    raw_subj = req.subject or (req.lessonContext.get('subject') if isinstance(req.lessonContext, dict) else None)
    clean_subj = " ".join((raw_subj or "").split()) or None
    conv_id = req.conversationId

    with SessionLocal() as db:
        effective_char = _resolve_character_id(db, user['id'], req.characterId)
        conv = None
        if conv_id:
            conv = db.query(Conversation).filter_by(id=conv_id, userId=user['id']).first()
            if not conv or (clean_subj and (conv.subject or "").strip().lower() != clean_subj.lower()):
                conv_id = None
                conv = None

        if not conv_id and clean_subj:
            conv = (
                db.query(Conversation)
                .filter(Conversation.userId == user['id'], func.lower(Conversation.subject) == clean_subj.lower())
                .order_by(Conversation.updatedAt.desc())
                .first()
            )
            if conv:
                conv_id = conv.id

        if not conv_id:
            conv_id = f"conv-{uuid.uuid4()}"
            conv = Conversation(
                id=conv_id,
                userId=user['id'],
                characterId=effective_char,
                subject=clean_subj,
                createdAt=now,
                updatedAt=now
            )
            db.add(conv)
            db.flush()
        elif conv and conv.characterId != effective_char:
            conv.characterId = effective_char

        user_msg_id = f"msg-{uuid.uuid4()}"
        user_msg = Message(
            id=user_msg_id,
            conversationId=conv_id,
            role='user',
            content=req.message.strip(),
            metadata_=None,
            createdAt=now
        )
        db.add(user_msg)
        db.commit()

    # Process through runtime policy enforcement and companion
    enforcement = process_teen_message_with_enforcement(
        user['id'],
        conv_id,
        req.message.strip(),
        effective_char,
        lesson_context=req.lessonContext,
    )

    if enforcement.decision == 'ERROR':
        with SessionLocal() as db:
            orphan = db.get(Message, user_msg_id)
            if orphan:
                db.delete(orphan)
                db.commit()
        raise HTTPException(
            status_code=502,
            detail=enforcement.responseContent or "AI Companion encountered an error.",
        )

    bot_msg_id = f"msg-{uuid.uuid4()}"
    role = 'mentor' if enforcement.isIntervention else 'assistant'
    meta_json = {
        'decision': enforcement.decision,
        'mentorIntervention': enforcement.mentorIntervention.model_dump() if enforcement.mentorIntervention else None,
        'reasonCode': enforcement.reasonCode,
        'policyVersionId': enforcement.policyVersionId,
    } if enforcement.isIntervention else None

    bot_now = now_iso()
    with SessionLocal() as db:
        bot_msg = Message(
            id=bot_msg_id,
            conversationId=conv_id,
            role=role,
            content=enforcement.responseContent,
            metadata_=meta_json,
            createdAt=bot_now
        )
        db.add(bot_msg)
        conv = db.get(Conversation, conv_id)
        if conv:
            conv.updatedAt = bot_now
        db.commit()

    reward = None
    if user.get('role') == 'teen':
        chat_subject = req.lessonContext.get('subject') if isinstance(req.lessonContext, dict) else None
        reward = record_study_activity(
            user_id=user['id'],
            event_type="chat_reflection",
            details=f"Companion discussion with {effective_char}",
            minutes_spent=10,
            subject=chat_subject,
        )

    return {
        "success": True,
        "conversationId": conv_id,
        "characterId": effective_char,
        "userMessageId": user_msg_id,
        "botMessageId": bot_msg_id,
        "enforcement": enforcement.model_dump(),
        "reward": reward
    }
