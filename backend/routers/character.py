from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
import uuid
from backend.auth_util import get_current_user
from backend.database import SessionLocal
from backend.models_orm import CharacterPreference
from backend.characters import CHARACTERS
from backend.utils import now_iso

router = APIRouter(prefix="/api/character", tags=["character"])

class SetPreferenceRequest(BaseModel):
    characterId: str
    style: str = "default"

@router.get("")
def get_character_preferences(request: Request):
    user = get_current_user(request)
    char_id = 'moss'
    style = 'reflective'

    with SessionLocal() as db:
        pref = db.query(CharacterPreference).filter_by(userId=user['id']).first()
        if pref:
            char_id = pref.characterId
            style = pref.style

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

    now = now_iso()
    with SessionLocal() as db:
        pref = db.query(CharacterPreference).filter_by(userId=user['id']).first()
        if pref:
            pref.characterId = req.characterId
            pref.style = req.style
            pref.updatedAt = now
        else:
            pref = CharacterPreference(
                id=f"pref-{uuid.uuid4().hex[:8]}",
                userId=user['id'],
                characterId=req.characterId,
                style=req.style,
                updatedAt=now
            )
            db.add(pref)
        db.commit()

    return {
        "success": True,
        "preferences": {
            "characterId": req.characterId,
            "style": req.style,
            "character": CHARACTERS[req.characterId]
        }
    }
