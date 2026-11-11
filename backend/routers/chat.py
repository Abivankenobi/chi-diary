from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
import uuid
import json
from datetime import datetime
from backend.auth_util import get_current_user
from backend.database import get_db_connection
from backend.policy.enforcement import process_teen_message_with_enforcement
from backend.gamification import record_study_activity

router = APIRouter(prefix="/api/chat", tags=["chat"])

class ChatMessageRequest(BaseModel):
    message: str
    conversationId: Optional[str] = None
    characterId: Optional[str] = 'moss'

@router.get("")
def get_chat_history(request: Request, conversationId: Optional[str] = None):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()

    conv_id = conversationId
    if not conv_id:
        cur.execute("SELECT * FROM conversations WHERE userId = ? ORDER BY updatedAt DESC LIMIT 1", (user['id'],))
        conv = cur.fetchone()
        if not conv:
            now = datetime.utcnow().isoformat() + "Z"
            conv_id = f"conv-{uuid.uuid4()}"
            with conn:
                conn.execute(
                    "INSERT INTO conversations (id, userId, characterId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)",
                    (conv_id, user['id'], 'moss', now, now)
                )
        else:
            conv_id = conv['id']

    cur.execute("SELECT * FROM messages WHERE conversationId = ? ORDER BY createdAt ASC", (conv_id,))
    messages = []
    for r in cur.fetchall():
        m_dict = dict(r)
        m_dict['metadata'] = json.loads(m_dict['metadata']) if m_dict['metadata'] else None
        messages.append(m_dict)

    conn.close()
    return {"conversationId": conv_id, "messages": messages}

@router.post("")
def send_chat_message(req: ChatMessageRequest, request: Request):
    user = get_current_user(request)
    if not req.message or not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    conn = get_db_connection()
    cur = conn.cursor()
    conv_id = req.conversationId
    now = datetime.utcnow().isoformat() + "Z"

    if conv_id:
        cur.execute("SELECT id FROM conversations WHERE id = ? AND userId = ?", (conv_id, user['id']))
        if not cur.fetchone():
            conv_id = None

    if not conv_id:
        conv_id = f"conv-{uuid.uuid4()}"
        with conn:
            conn.execute(
                "INSERT INTO conversations (id, userId, characterId, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)",
                (conv_id, user['id'], req.characterId or 'moss', now, now)
            )

    user_msg_id = f"msg-{uuid.uuid4()}"
    with conn:
        conn.execute(
            "INSERT INTO messages (id, conversationId, role, content, createdAt) VALUES (?, ?, ?, ?, ?)",
            (user_msg_id, conv_id, 'user', req.message.strip(), now)
        )

    # Process through runtime policy enforcement and companion
    enforcement = process_teen_message_with_enforcement(
        user['id'],
        conv_id,
        req.message.strip(),
        req.characterId or 'moss'
    )

    bot_msg_id = f"msg-{uuid.uuid4()}"
    role = 'mentor' if enforcement.isIntervention else 'assistant'
    meta_json = json.dumps({
        'decision': enforcement.decision,
        'mentorIntervention': enforcement.mentorIntervention.model_dump() if enforcement.mentorIntervention else None,
        'reasonCode': enforcement.reasonCode,
        'policyVersionId': enforcement.policyVersionId,
    }) if enforcement.isIntervention else None

    bot_now = datetime.utcnow().isoformat() + "Z"
    with conn:
        conn.execute(
            "INSERT INTO messages (id, conversationId, role, content, metadata, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
            (bot_msg_id, conv_id, role, enforcement.responseContent, meta_json, bot_now)
        )
        conn.execute("UPDATE conversations SET updatedAt = ? WHERE id = ?", (bot_now, conv_id))

    conn.close()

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
