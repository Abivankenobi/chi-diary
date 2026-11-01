from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
import uuid
from datetime import datetime
from backend.auth_util import get_current_user
from backend.database import get_db_connection
from backend.characters import CHARACTERS

router = APIRouter(prefix="/api/character", tags=["character"])

class SetPreferenceRequest(BaseModel):
    characterId: str
    style: str = "default"

@router.get("")
def get_character_preferences(request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM character_preferences WHERE userId = ?", (user['id'],))
    pref = cur.fetchone()
    conn.close()

    char_id = pref['characterId'] if pref else 'moss'
    style = pref['style'] if pref else 'reflective'

    return {
        "preferences": {
            "characterId": char_id,
            "style": style,
            "character": CHARACTERS.get(char_id, CHARACTERS['moss'])
        },
        "availableCharacters": list(CHARACTERS.values())
    }

@router.post("")
def set_character_preference(req: SetPreferenceRequest, request: Request):
    user = get_current_user(request)
    if req.characterId not in CHARACTERS:
        raise HTTPException(status_code=400, detail="Invalid character selected")

    conn = get_db_connection()
    now = datetime.utcnow().isoformat() + "Z"
    with conn:
        cur = conn.cursor()
        cur.execute("SELECT id FROM character_preferences WHERE userId = ?", (user['id'],))
        existing = cur.fetchone()
        if existing:
            conn.execute(
                "UPDATE character_preferences SET characterId = ?, style = ?, updatedAt = ? WHERE userId = ?",
                (req.characterId, req.style, now, user['id'])
            )
        else:
            conn.execute(
                "INSERT INTO character_preferences (id, userId, characterId, style, updatedAt) VALUES (?, ?, ?, ?, ?)",
                (f"pref-{uuid.uuid4()}", user['id'], req.characterId, req.style, now)
            )
    conn.close()

    return {
        "success": True,
        "preferences": {
            "characterId": req.characterId,
            "style": req.style,
            "character": CHARACTERS[req.characterId]
        }
    }
