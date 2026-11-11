from fastapi import APIRouter, Request, Response, HTTPException
from pydantic import BaseModel
from typing import Literal, Optional, List
import uuid
import secrets
from datetime import datetime, timedelta

from backend.auth_util import get_current_user
from backend.database import SessionLocal, db_session, hash_password, verify_password
from backend.models_orm import (
    User, Session as UserSession, CharacterPreference, StudySubject,
    GamificationProfile, StudySchedule, Policy, PolicyVersion
)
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

def create_session(db, user_id: str, days: int = 14) -> str:
    token = secrets.token_hex(32)
    now = datetime.now()
    expires_at = (now + timedelta(days=days)).isoformat()
    session = UserSession(
        token=token,
        userId=user_id,
        expiresAt=expires_at,
        createdAt=now.isoformat()
    )
    db.add(session)
    return token

def set_auth_cookies(response: Response, token: str, user_id: str, role: str):
    max_age = 60 * 60 * 24 * 14
    response.set_cookie(key="chi_session_token", value=token, max_age=max_age, path="/", samesite="lax", httponly=False)
    response.set_cookie(key="chi_user_id", value=user_id, max_age=max_age, path="/", samesite="lax", httponly=False)
    response.set_cookie(key="chi_user_role", value=role, max_age=max_age, path="/", samesite="lax", httponly=False)

@router.get("/me")
def get_me(request: Request):
    user = get_current_user(request)
    family_members = []

    with SessionLocal() as db:
        if user['role'] == 'parent':
            # Get all linked children
            children = db.query(User).filter(
                (User.parentId == user['id']) | (User.familyCode == user.get('familyCode', ''))
            ).filter(User.id != user['id']).all()
            for child in children:
                cd = child.to_dict()
                if child.gamification_profile:
                    cd.update({
                        'stars': child.gamification_profile.stars,
                        'currentStreak': child.gamification_profile.currentStreak,
                        'level': child.gamification_profile.level,
                        'levelTitle': child.gamification_profile.levelTitle
                    })
                family_members.append(cd)
        elif user['role'] == 'teen':
            if user.get('parentId'):
                parent = db.get(User, user['parentId'])
                if parent:
                    family_members = [{
                        'id': parent.id,
                        'displayName': parent.displayName,
                        'email': parent.email,
                        'avatar': parent.avatar,
                        'familyCode': parent.familyCode
                    }]

    return {
        "user": user,
        "family": family_members
    }

@router.post("/signup/teen")
def signup_teen(req: TeenSignupRequest, response: Response):
    now = now_iso()
    clean_email = req.email.lower().strip()

    with SessionLocal() as db:
        existing = db.query(User).filter(User.email == clean_email).first()
        if existing:
            raise HTTPException(status_code=400, detail="An account with this email already exists.")

        teen_id = f"teen-{uuid.uuid4().hex[:8]}"
        pw_hash = hash_password(req.password)

        parent_id = None
        family_code = req.familyCode.strip().upper() if req.familyCode else None
        if family_code:
            parent = db.query(User).filter(User.familyCode == family_code, User.role == 'parent').first()
            if parent:
                parent_id = parent.id

        # 1. Insert Teen User
        teen_user = User(
            id=teen_id,
            role='teen',
            displayName=req.displayName.strip(),
            email=clean_email,
            passwordHash=pw_hash,
            avatar=req.avatar or '🌱',
            parentId=parent_id,
            familyCode=family_code,
            gradeLevel=req.gradeLevel or 'Grade 9',
            learningStyle=req.learningStyle or 'Visual & Reflective',
            studyGoal=req.studyGoal or 'Master high school fundamentals',
            createdAt=now,
            updatedAt=now
        )
        db.add(teen_user)

        # 2. Character preference
        char_id = req.characterId if req.characterId in ['moss', 'nova', 'pip'] else 'moss'
        db.add(CharacterPreference(
            id=f"pref-{uuid.uuid4().hex[:8]}",
            userId=teen_id,
            characterId=char_id,
            style='reflective',
            updatedAt=now
        ))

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
            db.add(StudySubject(
                id=f"subj-{uuid.uuid4().hex[:8]}",
                userId=teen_id,
                subjectNumber=num,
                name=name,
                targetGoal=goal,
                color=col,
                createdAt=now,
                updatedAt=now
            ))

        # 4. Gamification Profile
        db.add(GamificationProfile(
            userId=teen_id,
            score=100,
            stars=5,
            currentStreak=1,
            longestStreak=1,
            level=1,
            levelTitle='Focus Explorer',
            updatedAt=now
        ))

        # 5. Study Schedule
        db.add(StudySchedule(
            id=f"sched-{uuid.uuid4().hex[:8]}",
            userId=teen_id,
            enabled=1,
            startHour=16,
            startMinute=0,
            endHour=19,
            endMinute=0,
            activeDays=["mon", "tue", "wed", "thu", "fri"],
            studyGoalMinutes=45,
            bonusStarMultiplier=2,
            activeNowOverride=1,
            parentNote='Daily focus hours: complete homework reflections and practice.',
            updatedAt=now
        ))

        # 6. Session Token
        token = create_session(db, teen_id)
        db.commit()

    set_auth_cookies(response, token, teen_id, 'teen')

    return {
        "success": True,
        "message": "Teen profile created successfully!",
        "user": {
            "id": teen_id,
            "role": "teen",
            "displayName": req.displayName.strip(),
            "email": clean_email,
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
    now = now_iso()
    clean_email = req.email.lower().strip()

    with SessionLocal() as db:
        existing = db.query(User).filter(User.email == clean_email).first()
        if existing:
            raise HTTPException(status_code=400, detail="An account with this email already exists.")

        parent_id = f"parent-{uuid.uuid4().hex[:8]}"
        family_code = f"QUEST-{secrets.token_hex(2).upper()}"
        pw_hash = hash_password(req.password)

        # 1. Insert Parent
        parent_user = User(
            id=parent_id,
            role='parent',
            displayName=req.displayName.strip(),
            email=clean_email,
            passwordHash=pw_hash,
            avatar=req.avatar or '🛡️',
            familyCode=family_code,
            createdAt=now,
            updatedAt=now
        )
        db.add(parent_user)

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
        db.add(Policy(
            id=policy_id,
            ownerUserId=parent_id,
            name="Academic Integrity Boundary",
            currentVersion=1,
            status='ACTIVE',
            createdAt=now,
            updatedAt=now
        ))
        db.add(PolicyVersion(
            id=f"pv-{uuid.uuid4().hex[:8]}",
            policyId=policy_id,
            versionNumber=1,
            naturalLanguageRule="Help my child understand homework without writing the final assignment for submission.",
            structuredPolicy=initial_policy,
            status='ACTIVE',
            createdAt=now,
            activatedAt=now
        ))

        # 3. Create Linked Child Profile if childName was provided
        linked_teen = None
        if req.childName and req.childName.strip():
            teen_id = f"teen-{uuid.uuid4().hex[:8]}"
            child_name = req.childName.strip()
            child_email = f"{child_name.lower().replace(' ', '')}@{family_code.lower()}.local"
            child_pw_hash = hash_password("study1234")

            db.add(User(
                id=teen_id,
                role='teen',
                displayName=child_name,
                email=child_email,
                passwordHash=child_pw_hash,
                avatar='🌱',
                parentId=parent_id,
                familyCode=family_code,
                gradeLevel=req.childGrade or 'Grade 9',
                learningStyle='Visual & Reflective',
                studyGoal='Master high school fundamentals',
                createdAt=now,
                updatedAt=now
            ))

            db.add(CharacterPreference(
                id=f"pref-{uuid.uuid4().hex[:8]}",
                userId=teen_id,
                characterId='moss',
                style='reflective',
                updatedAt=now
            ))

            default_subjects = [
                (1, "Mathematics", "Problem-solving, algebra & calculus mastery", "blue"),
                (2, "Physics", "Mechanics, energy & lab conceptual foundations", "emerald"),
                (3, "Chemistry", "Molecular structures, reactions & equations", "purple"),
                (4, "Biology", "Cellular biology, genetics & ecology systems", "teal"),
                (5, "Literature & English", "Essay analysis, themes & rhetoric", "amber"),
                (6, "World History", "Historical contexts, sources & critical essays", "rose")
            ]
            for num, sname, sgoal, scol in default_subjects:
                db.add(StudySubject(
                    id=f"subj-{uuid.uuid4().hex[:8]}",
                    userId=teen_id,
                    subjectNumber=num,
                    name=sname,
                    targetGoal=sgoal,
                    color=scol,
                    createdAt=now,
                    updatedAt=now
                ))

            db.add(GamificationProfile(
                userId=teen_id,
                score=100,
                stars=5,
                currentStreak=1,
                longestStreak=1,
                level=1,
                levelTitle='Focus Explorer',
                updatedAt=now
            ))

            db.add(StudySchedule(
                id=f"sched-{uuid.uuid4().hex[:8]}",
                userId=teen_id,
                enabled=1,
                startHour=16,
                startMinute=0,
                endHour=19,
                endMinute=0,
                activeDays=["mon", "tue", "wed", "thu", "fri"],
                studyGoalMinutes=45,
                bonusStarMultiplier=2,
                activeNowOverride=1,
                parentNote='Mandated study hours: complete homework reflections and practice.',
                updatedAt=now
            ))

            linked_teen = {
                "id": teen_id,
                "displayName": child_name,
                "email": child_email,
                "temporaryPassword": "study1234"
            }

        # 4. Session Token
        token = create_session(db, parent_id)
        db.commit()

    set_auth_cookies(response, token, parent_id, 'parent')

    return {
        "success": True,
        "message": "Parent guardian account created!",
        "user": {
            "id": parent_id,
            "role": "parent",
            "displayName": req.displayName.strip(),
            "email": clean_email,
            "avatar": req.avatar,
            "familyCode": family_code
        },
        "linkedChild": linked_teen
    }

@router.post("/login")
def login(req: LoginRequest, response: Response):
    email_clean = req.email.lower().strip()

    with SessionLocal() as db:
        user = db.query(User).filter(
            (User.email == email_clean) | (User.displayName == req.email.strip())
        ).first()

        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password.")

        pw_hash = user.passwordHash
        # Verify password (also allow 'demo1234' on default accounts)
        if not pw_hash or not verify_password(req.password, pw_hash):
            if not (user.id in ['teen-1', 'parent-1'] and req.password in ['demo1234', 'password']):
                raise HTTPException(status_code=401, detail="Invalid email or password.")

        token = create_session(db, user.id)
        db.commit()

        user_dict = user.to_dict()

    set_auth_cookies(response, token, user_dict['id'], user_dict['role'])

    return {
        "success": True,
        "message": "Logged in successfully!",
        "user": user_dict
    }

@router.post("/logout")
def logout(request: Request, response: Response):
    session_token = request.cookies.get('chi_session_token')
    if session_token:
        with SessionLocal() as db:
            sess = db.get(UserSession, session_token)
            if sess:
                db.delete(sess)
                db.commit()

    response.delete_cookie(key="chi_session_token", path="/")
    response.delete_cookie(key="chi_user_id", path="/")
    return {"success": True, "message": "Logged out successfully."}

@router.put("/profile")
def update_profile(req: UpdateProfileRequest, request: Request):
    user = get_current_user(request)
    now = now_iso()

    with SessionLocal() as db:
        u = db.get(User, user['id'])
        if not u:
            raise HTTPException(status_code=404, detail="User not found")

        if req.displayName is not None:
            u.displayName = req.displayName.strip()
        if req.avatar is not None:
            u.avatar = req.avatar.strip()
        if req.gradeLevel is not None:
            u.gradeLevel = req.gradeLevel.strip()
        if req.learningStyle is not None:
            u.learningStyle = req.learningStyle.strip()
        if req.studyGoal is not None:
            u.studyGoal = req.studyGoal.strip()
        if req.bio is not None:
            u.bio = req.bio.strip()

        u.updatedAt = now
        db.commit()
        updated_user = u.to_dict()

    return {
        "success": True,
        "message": "Profile updated successfully!",
        "user": updated_user
    }

@router.post("/family/link")
def link_family(req: LinkFamilyRequest, request: Request):
    user = get_current_user(request)
    code = req.familyCode.strip().upper()

    with SessionLocal() as db:
        parent = db.query(User).filter(User.familyCode == code, User.role == 'parent').first()
        if not parent:
            raise HTTPException(status_code=404, detail="Family code not found. Please double-check the code with your parent.")

        teen = db.get(User, user['id'])
        if teen:
            teen.parentId = parent.id
            teen.familyCode = code
            db.commit()

        parent_name = parent.displayName
        parent_id = parent.id

    return {
        "success": True,
        "message": f"Successfully linked to {parent_name}'s family account!",
        "parentId": parent_id,
        "familyCode": code
    }

@router.post("/switch")
def switch_role(req: SwitchRoleRequest, response: Response):
    user_id = 'parent-1' if req.role == 'parent' else 'teen-1'
    display_name = 'Jordan' if req.role == 'parent' else 'Alex'

    with SessionLocal() as db:
        token = create_session(db, user_id)
        db.commit()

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
