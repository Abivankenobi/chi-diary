from fastapi import Request
from typing import Dict, Any, Optional
from datetime import datetime
from backend.database import SessionLocal
from backend.models_orm import User, Session as UserSession
from backend.utils import now_iso

def get_current_user(request: Request) -> Dict[str, Any]:
    # 1. Check session token in cookie or Bearer header
    session_token = request.cookies.get('chi_session_token')
    auth_header = request.headers.get('authorization')
    if not session_token and auth_header and auth_header.startswith('Bearer '):
        session_token = auth_header[7:].strip()

    now = now_iso()
    user_data = None

    with SessionLocal() as db:
        if session_token:
            sess = db.query(UserSession).filter(UserSession.token == session_token, UserSession.expiresAt > now).first()
            if sess and sess.user:
                user_data = sess.user.to_dict()

        # 2. Check explicit user ID cookie or header
        if not user_data:
            user_id = request.cookies.get('chi_user_id') or request.headers.get('x-user-id')
            if user_id:
                u = db.get(User, user_id)
                if u:
                    user_data = u.to_dict()

        # 3. Fallback to role cookie (Alex for teen, Jordan for parent)
        if not user_data:
            role_cookie = request.cookies.get('chi_user_role') or request.headers.get('x-user-role')
            target_role = 'parent' if role_cookie == 'parent' else 'teen'
            target_id = 'parent-1' if target_role == 'parent' else 'teen-1'
            u = db.get(User, target_id)
            if u:
                user_data = u.to_dict()

    if user_data:
        return user_data

    # Default fallback safety
    return {
        'id': 'teen-1',
        'role': 'teen',
        'displayName': 'Alex',
        'email': 'alex@learnquest.local',
        'avatar': '🌱',
        'gradeLevel': 'Grade 9',
        'learningStyle': 'Visual & Reflective',
        'studyGoal': 'Master high school fundamentals'
    }
