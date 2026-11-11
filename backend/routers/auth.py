from fastapi import APIRouter, Request, Response, HTTPException
from pydantic import BaseModel
from typing import Literal, Optional, List
import uuid
import secrets
from datetime import datetime, timedelta
from backend.auth_util import get_current_user
from backend.database import get_db_connection, hash_password, verify_password
from backend.utils import now_iso

router = APIRouter(prefix="/api/auth", tags=["auth"])

class SwitchRoleRequest(BaseModel):
    role: Literal['teen', 'parent']

class TeenSignupRequest(BaseModel):
    displayName: str
    email: str
    password: str
    gradeLevel: Optional[str] = "Grade 9"
    learningStyle: Optional[str] = "Visual & Reflective"
    characterId: Optional[str] = "moss"
    studyGoal: Optional[str] = "Master high school fundamentals"
    familyCode: Optional[str] = None
    avatar: Optional[str] = "🌱"

class ParentSignupRequest(BaseModel):
    displayName: str
    email: str
    password: str
    childName: Optional[str] = None
    childGrade: Optional[str] = "Grade 9"
    supervisionMode: Optional[str] = "Balanced Guidance"
    avatar: Optional[str] = "🛡️"

class LoginRequest(BaseModel):
    email: str
    password: str

class UpdateProfileRequest(BaseModel):
    displayName: Optional[str] = None
    avatar: Optional[str] = None
    gradeLevel: Optional[str] = None
    learningStyle: Optional[str] = None
    studyGoal: Optional[str] = None
    bio: Optional[str] = None

class LinkFamilyRequest(BaseModel):
    familyCode: str

def create_session(conn, user_id: str, days: int = 14) -> str:
    token = secrets.token_hex(32)
    now = datetime.now()
    expires_at = (now + timedelta(days=days)).isoformat()
    conn.execute(
        "INSERT INTO sessions (token, userId, expiresAt, createdAt) VALUES (?, ?, ?, ?)",
        (token, user_id, expires_at, now.isoformat())
    )
    return token

def set_auth_cookies(response: Response, token: str, user_id: str, role: str):
    max_age = 60 * 60 * 24 * 14
    response.set_cookie(key="chi_session_token", value=token, max_age=max_age, path="/", samesite="lax", httponly=False)
    response.set_cookie(key="chi_user_id", value=user_id, max_age=max_age, path="/", samesite="lax", httponly=False)
    response.set_cookie(key="chi_user_role", value=role, max_age=max_age, path="/", samesite="lax", httponly=False)

@router.get("/me")
def get_me(request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()

    family_members = []
    if user['role'] == 'parent':
        # Get all linked children
        cur.execute("""
            SELECT u.id, u.displayName, u.avatar, u.gradeLevel, u.learningStyle,
                   gp.stars, gp.currentStreak, gp.level, gp.levelTitle
            FROM users u
            LEFT JOIN gamification_profiles gp ON u.id = gp.userId
            WHERE u.parentId = ? OR u.familyCode = ?
        """, (user['id'], user.get('familyCode', '')))
        family_members = [dict(r) for r in cur.fetchall()]
    elif user['role'] == 'teen':
        # Get parent details if linked
        if user.get('parentId'):
            cur.execute("SELECT id, displayName, email, avatar, familyCode FROM users WHERE id = ?", (user['parentId'],))
            row = cur.fetchone()
            if row:
                family_members = [dict(row)]

    conn.close()
    return {
        "user": user,
        "family": family_members
    }

@router.post("/signup/teen")
def signup_teen(req: TeenSignupRequest, response: Response):
    conn = get_db_connection()
    cur = conn.cursor()
    now = now_iso()

    # Check if email is already registered
    cur.execute("SELECT id FROM users WHERE email = ?", (req.email.lower().strip(),))
    if cur.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    teen_id = f"teen-{uuid.uuid4().hex[:8]}"
    pw_hash = hash_password(req.password)

    parent_id = None
    family_code = req.familyCode.strip().upper() if req.familyCode else None
    if family_code:
        cur.execute("SELECT id FROM users WHERE familyCode = ? AND role = 'parent'", (family_code,))
        parent_row = cur.fetchone()
        if parent_row:
            parent_id = parent_row['id']

    with conn:
        # 1. Insert Teen User
        conn.execute("""
            INSERT INTO users (id, role, displayName, email, passwordHash, avatar, parentId, familyCode, gradeLevel, learningStyle, studyGoal, createdAt, updatedAt)
            VALUES (?, 'teen', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (teen_id, req.displayName.strip(), req.email.lower().strip(), pw_hash, req.avatar, parent_id, family_code, req.gradeLevel, req.learningStyle, req.studyGoal, now, now))

        # 2. Character preference
        char_id = req.characterId if req.characterId in ['moss', 'echo', 'zephyr', 'nova'] else 'moss'
        conn.execute("""
            INSERT INTO character_preferences (id, userId, characterId, style, updatedAt)
            VALUES (?, ?, ?, 'reflective', ?)
        """, (f"pref-{uuid.uuid4().hex[:8]}", teen_id, char_id, now))

        # 3. Seed 6 Default Study Subjects
        default_subjects = [
            (1, "Mathematics", "Problem-solving, algebra & calculus mastery", "blue"),
            (2, "Physics", "Mechanics, energy & lab conceptual foundations", "emerald"),
            (3, "Chemistry", "Molecular structures, reactions & equations", "purple"),
            (4, "Biology", "Cellular biology, genetics & ecology systems", "teal"),
            (5, "Literature & English", "Essay analysis, themes & rhetoric", "amber"),
            (6, "World History", "Historical contexts, sources & critical essays", "rose")
        ]
        for num, name, goal, col in default_subjects:
            conn.execute("""
                INSERT INTO study_subjects (id, userId, subjectNumber, name, targetGoal, color, createdAt, updatedAt)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (f"subj-{uuid.uuid4().hex[:8]}", teen_id, num, name, goal, col, now, now))

        # 4. Gamification Profile
        conn.execute("""
            INSERT INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, level, levelTitle, updatedAt)
            VALUES (?, 100, 5, 1, 1, 1, 'Focus Explorer', ?)
        """, (teen_id, now))

        # 5. Study Schedule
        conn.execute("""
            INSERT INTO study_schedules (id, userId, enabled, startHour, startMinute, endHour, endMinute, activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt)
            VALUES (?, ?, 1, 16, 0, 19, 0, '["mon","tue","wed","thu","fri"]', 45, 2, 1, 'Daily focus hours: complete homework reflections and practice.', ?)
        """, (f"sched-{uuid.uuid4().hex[:8]}", teen_id, now))

        # 6. Session Token
        token = create_session(conn, teen_id)

    conn.close()
    set_auth_cookies(response, token, teen_id, 'teen')

    return {
        "success": True,
        "message": "Teen profile created successfully!",
        "user": {
            "id": teen_id,
            "role": "teen",
            "displayName": req.displayName.strip(),
            "email": req.email.lower().strip(),
            "avatar": req.avatar,
            "gradeLevel": req.gradeLevel,
            "learningStyle": req.learningStyle,
            "studyGoal": req.studyGoal,
            "parentId": parent_id,
            "familyCode": family_code
        }
    }

@router.post("/signup/parent")
def signup_parent(req: ParentSignupRequest, response: Response):
    conn = get_db_connection()
    cur = conn.cursor()
    now = now_iso()

    cur.execute("SELECT id FROM users WHERE email = ?", (req.email.lower().strip(),))
    if cur.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    parent_id = f"parent-{uuid.uuid4().hex[:8]}"
    family_code = f"QUEST-{secrets.token_hex(2).upper()}"
    pw_hash = hash_password(req.password)

    with conn:
        # 1. Insert Parent
        conn.execute("""
            INSERT INTO users (id, role, displayName, email, passwordHash, avatar, familyCode, createdAt, updatedAt)
            VALUES (?, 'parent', ?, ?, ?, ?, ?, ?, ?)
        """, (parent_id, req.displayName.strip(), req.email.lower().strip(), pw_hash, req.avatar, family_code, now, now))

        # 2. Seed Default Academic Policy Draft
        policy_id = f"policy-{uuid.uuid4().hex[:8]}"
        initial_policy = {
            "name": "Academic Integrity & Homework Boundary",
            "description": "Encourage learning without writing complete submission-ready assignments.",
            "scope": "homework_assistance",
            "allowed_behaviors": ["Explain concepts", "Provide hints", "Review student attempts"],
            "disallowed_behaviors": ["Generate complete essays or homework solutions for direct submission"],
            "preferred_alternatives": ["Guide step-by-step", "Provide conceptual outlines"],
            "severity": "moderate"
        }
        import json
        conn.execute("""
            INSERT INTO policies (id, ownerUserId, name, currentVersion, status, createdAt, updatedAt)
            VALUES (?, ?, 'Academic Integrity Boundary', 1, 'ACTIVE', ?, ?)
        """, (policy_id, parent_id, now, now))

        conn.execute("""
            INSERT INTO policy_versions (id, policyId, versionNumber, naturalLanguageRule, structuredPolicy, status, createdAt, activatedAt)
            VALUES (?, ?, 1, 'Help my child understand homework without writing the final assignment for submission.', ?, 'ACTIVE', ?, ?)
        """, (f"pv-{uuid.uuid4().hex[:8]}", policy_id, json.dumps(initial_policy), now, now))

        # 3. Create Linked Child Profile if childName was provided
        linked_teen = None
        if req.childName and req.childName.strip():
            teen_id = f"teen-{uuid.uuid4().hex[:8]}"
            child_name = req.childName.strip()
            child_email = f"{child_name.lower().replace(' ', '')}@{family_code.lower()}.local"
            child_pw_hash = hash_password("study1234")

            conn.execute("""
                INSERT INTO users (id, role, displayName, email, passwordHash, avatar, parentId, familyCode, gradeLevel, learningStyle, studyGoal, createdAt, updatedAt)
                VALUES (?, 'teen', ?, ?, ?, '🌱', ?, ?, ?, 'Visual & Reflective', 'Master high school fundamentals', ?, ?)
            """, (teen_id, child_name, child_email, child_pw_hash, parent_id, family_code, req.childGrade, now, now))

            conn.execute("""
                INSERT INTO character_preferences (id, userId, characterId, style, updatedAt)
                VALUES (?, ?, 'moss', 'reflective', ?)
            """, (f"pref-{uuid.uuid4().hex[:8]}", teen_id, now))

            default_subjects = [
                (1, "Mathematics", "Problem-solving, algebra & calculus mastery", "blue"),
                (2, "Physics", "Mechanics, energy & lab conceptual foundations", "emerald"),
                (3, "Chemistry", "Molecular structures, reactions & equations", "purple"),
                (4, "Biology", "Cellular biology, genetics & ecology systems", "teal"),
                (5, "Literature & English", "Essay analysis, themes & rhetoric", "amber"),
                (6, "World History", "Historical contexts, sources & critical essays", "rose")
            ]
            for num, sname, sgoal, scol in default_subjects:
                conn.execute("""
                    INSERT INTO study_subjects (id, userId, subjectNumber, name, targetGoal, color, createdAt, updatedAt)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """, (f"subj-{uuid.uuid4().hex[:8]}", teen_id, num, sname, sgoal, scol, now, now))

            conn.execute("""
                INSERT INTO gamification_profiles (userId, score, stars, currentStreak, longestStreak, level, levelTitle, updatedAt)
                VALUES (?, 100, 5, 1, 1, 1, 'Focus Explorer', ?)
            """, (teen_id, now))

            conn.execute("""
                INSERT INTO study_schedules (id, userId, enabled, startHour, startMinute, endHour, endMinute, activeDays, studyGoalMinutes, bonusStarMultiplier, activeNowOverride, parentNote, updatedAt)
                VALUES (?, ?, 1, 16, 0, 19, 0, '["mon","tue","wed","thu","fri"]', 45, 2, 1, 'Mandated study hours: complete homework reflections and practice.', ?)
            """, (f"sched-{uuid.uuid4().hex[:8]}", teen_id, now))

            linked_teen = {
                "id": teen_id,
                "displayName": child_name,
                "email": child_email,
                "temporaryPassword": "study1234"
            }

        # 4. Session Token
        token = create_session(conn, parent_id)

    conn.close()
    set_auth_cookies(response, token, parent_id, 'parent')

    return {
        "success": True,
        "message": "Parent guardian account created!",
        "user": {
            "id": parent_id,
            "role": "parent",
            "displayName": req.displayName.strip(),
            "email": req.email.lower().strip(),
            "avatar": req.avatar,
            "familyCode": family_code
        },
        "linkedChild": linked_teen
    }

@router.post("/login")
def login(req: LoginRequest, response: Response):
    conn = get_db_connection()
    cur = conn.cursor()

    email_clean = req.email.lower().strip()
    cur.execute("SELECT * FROM users WHERE email = ? OR displayName = ?", (email_clean, req.email.strip()))
    user_row = cur.fetchone()

    if not user_row:
        conn.close()
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    user = dict(user_row)
    pw_hash = user.get('passwordHash')

    # Verify password (also allow 'demo1234' on demo accounts)
    if not pw_hash or not verify_password(req.password, pw_hash):
        if not (user['id'] in ['teen-1', 'parent-1'] and req.password in ['demo1234', 'password']):
            conn.close()
            raise HTTPException(status_code=401, detail="Invalid email or password.")

    with conn:
        token = create_session(conn, user['id'])

    conn.close()
    set_auth_cookies(response, token, user['id'], user['role'])

    user.pop('passwordHash', None)
    return {
        "success": True,
        "message": "Logged in successfully!",
        "user": user
    }

@router.post("/logout")
def logout(request: Request, response: Response):
    session_token = request.cookies.get('chi_session_token')
    if session_token:
        conn = get_db_connection()
        with conn:
            conn.execute("DELETE FROM sessions WHERE token = ?", (session_token,))
        conn.close()

    response.delete_cookie(key="chi_session_token", path="/")
    response.delete_cookie(key="chi_user_id", path="/")
    return {"success": True, "message": "Logged out successfully."}

@router.put("/profile")
def update_profile(req: UpdateProfileRequest, request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    now = now_iso()

    updates = []
    values = []

    if req.displayName is not None:
        updates.append("displayName = ?")
        values.append(req.displayName.strip())
    if req.avatar is not None:
        updates.append("avatar = ?")
        values.append(req.avatar.strip())
    if req.gradeLevel is not None:
        updates.append("gradeLevel = ?")
        values.append(req.gradeLevel.strip())
    if req.learningStyle is not None:
        updates.append("learningStyle = ?")
        values.append(req.learningStyle.strip())
    if req.studyGoal is not None:
        updates.append("studyGoal = ?")
        values.append(req.studyGoal.strip())
    if req.bio is not None:
        updates.append("bio = ?")
        values.append(req.bio.strip())

    if updates:
        updates.append("updatedAt = ?")
        values.append(now)
        values.append(user['id'])

        sql = f"UPDATE users SET {', '.join(updates)} WHERE id = ?"
        with conn:
            conn.execute(sql, tuple(values))

    cur = conn.cursor()
    cur.execute("SELECT * FROM users WHERE id = ?", (user['id'],))
    updated_user = dict(cur.fetchone())
    conn.close()

    updated_user.pop('passwordHash', None)
    return {
        "success": True,
        "message": "Profile updated successfully!",
        "user": updated_user
    }

@router.post("/family/link")
def link_family(req: LinkFamilyRequest, request: Request):
    user = get_current_user(request)
    code = req.familyCode.strip().upper()

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("SELECT id, displayName FROM users WHERE familyCode = ? AND role = 'parent'", (code,))
    parent_row = cur.fetchone()
    if not parent_row:
        conn.close()
        raise HTTPException(status_code=404, detail="Family code not found. Please double-check the code with your parent.")

    parent_id = parent_row['id']
    with conn:
        conn.execute("UPDATE users SET parentId = ?, familyCode = ? WHERE id = ?", (parent_id, code, user['id']))
    conn.close()

    return {
        "success": True,
        "message": f"Successfully linked to {parent_row['displayName']}'s family account!",
        "parentId": parent_id,
        "familyCode": code
    }

@router.post("/switch")
def switch_role(req: SwitchRoleRequest, response: Response):
    user_id = 'parent-1' if req.role == 'parent' else 'teen-1'
    display_name = 'Jordan' if req.role == 'parent' else 'Alex'

    conn = get_db_connection()
    with conn:
        token = create_session(conn, user_id)
    conn.close()

    set_auth_cookies(response, token, user_id, req.role)

    return {
        "success": True,
        "role": req.role,
        "user": {
            "id": user_id,
            "displayName": display_name,
            "role": req.role
        }
    }
