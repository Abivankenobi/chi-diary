from fastapi import Request
from typing import Dict, Any, Optional
from datetime import datetime
from backend.database import get_db_connection
from backend.utils import now_iso

def get_current_user(request: Request) -> Dict[str, Any]:
    # 1. Check session token in cookie or Bearer header
    session_token = request.cookies.get('chi_session_token')
    auth_header = request.headers.get('authorization')
    if not session_token and auth_header and auth_header.startswith('Bearer '):
        session_token = auth_header[7:].strip()

    conn = get_db_connection()
    cur = conn.cursor()
    now = now_iso()

    user_row = None

    if session_token:
        cur.execute("""
            SELECT u.* FROM users u
            JOIN sessions s ON u.id = s.userId
            WHERE s.token = ? AND s.expiresAt > ?
        """, (session_token, now))
        user_row = cur.fetchone()

    # 2. Check explicit user ID cookie or header
    if not user_row:
        user_id = request.cookies.get('chi_user_id') or request.headers.get('x-user-id')
        if user_id:
            cur.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            user_row = cur.fetchone()

    # 3. Fallback to role cookie (Alex for teen, Jordan for parent)
    if not user_row:
        role_cookie = request.cookies.get('chi_user_role') or request.headers.get('x-user-role')
        target_role = 'parent' if role_cookie == 'parent' else 'teen'
        target_id = 'parent-1' if target_role == 'parent' else 'teen-1'
        cur.execute("SELECT * FROM users WHERE id = ?", (target_id,))
        user_row = cur.fetchone()

    conn.close()

    if user_row:
        u = dict(user_row)
        u.pop('passwordHash', None)
        return u

    # Default fallback safety
    return {
        'id': 'teen-1',
        'role': 'teen',
        'displayName': 'Alex',
        'email': 'alex@growwithme.local',
        'avatar': '🌱',
        'gradeLevel': 'Grade 9',
        'learningStyle': 'Visual & Reflective',
        'studyGoal': 'Master high school fundamentals'
    }
