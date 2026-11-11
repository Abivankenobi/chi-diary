from fastapi import Request
from typing import Dict, Any
from backend.database import get_db_connection

def get_current_user(request: Request) -> Dict[str, Any]:
    role_cookie = request.cookies.get('chi_user_role') or request.headers.get('x-user-role')
    target_role = 'parent' if role_cookie == 'parent' else 'teen'
    target_id = request.headers.get('x-user-id') or ('parent-1' if target_role == 'parent' else 'teen-1')

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT id, role, displayName FROM users WHERE id = ?", (target_id,))
    row = cur.fetchone()
    conn.close()

    if row:
        return {'id': row['id'], 'role': row['role'], 'displayName': row['displayName']}

    return {'id': target_id, 'role': target_role, 'displayName': 'Jordan' if target_role == 'parent' else 'Alex'}
