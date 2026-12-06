from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
import uuid
from backend.auth_util import get_current_user
from backend.database import SessionLocal
from backend.models_orm import Conversation, Message
from backend.policy.enforcement import process_teen_message_with_enforcement
from backend.gamification import record_study_activity
from backend.utils import now_iso

router = APIRouter(prefix="/api/chat", tags=["chat"])

class ChatMessageRequest(BaseModel):
    message: str
    conversationId: Optional[str] = None
    characterId: Optional[str] = 'moss'
    lessonContext: Optional[Dict[str, Any]] = None

@router.get("")
def get_chat_history(request: Request, conversationId: Optional[str] = None):
    user = get_current_user(request)
    now = now_iso()

    with SessionLocal() as db:
        conv_id = conversationId
        if not conv_id:
            conv = db.query(Conversation).filter_by(userId=user['id']).order_by(Conversation.updatedAt.desc()).first()
            if not conv:
                conv_id = f"conv-{uuid.uuid4()}"
                conv = Conversation(
                    id=conv_id,
                    userId=user['id'],
                    characterId='moss',
                    createdAt=now,
                    updatedAt=now
                )
                db.add(conv)
                db.commit()
            else:
                conv_id = conv.id

        msgs = db.query(Message).filter_by(conversationId=conv_id).order_by(Message.createdAt.asc()).all()
        messages = [m.to_dict() for m in msgs]

    return {"conversationId": conv_id, "messages": messages}

@router.post("")
def send_chat_message(req: ChatMessageRequest, request: Request):
    user = get_current_user(request)
    if not req.message or not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    now = now_iso()
    conv_id = req.conversationId

    with SessionLocal() as db:
        if conv_id:
            conv = db.query(Conversation).filter_by(id=conv_id, userId=user['id']).first()
            if not conv:
                conv_id = None

        if not conv_id:
            conv_id = f"conv-{uuid.uuid4()}"
            conv = Conversation(
                id=conv_id,
                userId=user['id'],
                characterId=req.characterId or 'moss',
                createdAt=now,
                updatedAt=now
            )
            db.add(conv)
            db.flush()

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
        req.characterId or 'moss',
        lesson_context=req.lessonContext,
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
        reward = record_study_activity(
            user_id=user['id'],
            event_type="chat_reflection",
            details=f"Companion discussion with {req.characterId or 'moss'}",
            minutes_spent=10
        )

    return {
        "success": True,
        "conversationId": conv_id,
        "userMessageId": user_msg_id,
        "botMessageId": bot_msg_id,
        "enforcement": enforcement.model_dump(),
        "reward": reward
    }
