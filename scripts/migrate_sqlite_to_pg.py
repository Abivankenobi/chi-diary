import sqlite3
import json
import os
import sys
from dotenv import load_dotenv

load_dotenv()

from backend.database import SessionLocal, get_database_url
from backend.models_orm import (
    User, Session as UserSession, CharacterPreference, DiaryEntry,
    StudySubject, NotebookEntry, Conversation, Message,
    Policy, PolicyVersion, ValidationRun, ValidationTestCase,
    PolicyDecision, StudySchedule, GamificationProfile, StudyEvent, AppSetting
)

def safe_json_load(val):
    if val is None:
        return None
    if isinstance(val, (dict, list)):
        return val
    try:
        return json.loads(val)
    except Exception:
        return val

def migrate():
    sqlite_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data', 'chi.db')
    if not os.path.exists(sqlite_path):
        print(f"SQLite file not found at {sqlite_path}. Nothing to migrate.")
        return

    print(f"Connecting to SQLite database: {sqlite_path}")
    sqlite_conn = sqlite3.connect(sqlite_path)
    sqlite_conn.row_factory = sqlite3.Row
    s_cur = sqlite_conn.cursor()

    pg_session = SessionLocal()
    print(f"Connected to PostgreSQL via {get_database_url()}")

    try:
        # 1. Users
        s_cur.execute("SELECT * FROM users")
        user_rows = s_cur.fetchall()
        print(f"Migrating {len(user_rows)} users...")
        # First insert users with parentId = None to avoid FK constraint issues
        for r in user_rows:
            d = dict(r)
            existing = pg_session.get(User, d['id'])
            if not existing:
                u = User(
                    id=d['id'],
                    role=d.get('role', 'teen'),
                    displayName=d.get('displayName', 'User'),
                    email=d.get('email'),
                    passwordHash=d.get('passwordHash'),
                    avatar=d.get('avatar', '🌱'),
                    parentId=None, # Updated in second pass
                    familyCode=d.get('familyCode'),
                    gradeLevel=d.get('gradeLevel', 'Grade 9'),
                    learningStyle=d.get('learningStyle', 'Visual & Reflective'),
                    bio=d.get('bio', ''),
                    studyGoal=d.get('studyGoal', 'Master high school fundamentals'),
                    createdAt=d.get('createdAt', ''),
                    updatedAt=d.get('updatedAt', '')
                )
                pg_session.add(u)
        pg_session.commit()

        # Second pass: update parentId
        for r in user_rows:
            d = dict(r)
            if d.get('parentId'):
                u = pg_session.get(User, d['id'])
                if u:
                    u.parentId = d.get('parentId')
        pg_session.commit()

        # 2. Sessions
        s_cur.execute("SELECT * FROM sessions")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(UserSession, d['token']):
                pg_session.add(UserSession(
                    token=d['token'],
                    userId=d['userId'],
                    expiresAt=d['expiresAt'],
                    createdAt=d['createdAt']
                ))
        pg_session.commit()

        # 3. Character Preferences
        s_cur.execute("SELECT * FROM character_preferences")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(CharacterPreference, d['id']):
                pg_session.add(CharacterPreference(
                    id=d['id'],
                    userId=d['userId'],
                    characterId=d['characterId'],
                    style=d['style'],
                    updatedAt=d['updatedAt']
                ))
        pg_session.commit()

        # 4. Diary Entries
        try:
            s_cur.execute("SELECT * FROM diary_entries")
            for r in s_cur.fetchall():
                d = dict(r)
                if not pg_session.get(DiaryEntry, d['id']):
                    pg_session.add(DiaryEntry(
                        id=d['id'],
                        userId=d['userId'],
                        title=d['title'],
                        content=d['content'],
                        createdAt=d['createdAt'],
                        updatedAt=d.get('updatedAt', '')
                    ))
            pg_session.commit()
        except Exception:
            pass

        # 5. Study Subjects
        s_cur.execute("SELECT * FROM study_subjects")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(StudySubject, d['id']):
                pg_session.add(StudySubject(
                    id=d['id'],
                    userId=d['userId'],
                    subjectNumber=d['subjectNumber'],
                    name=d['name'],
                    targetGoal=d['targetGoal'],
                    color=d.get('color', 'emerald'),
                    createdAt=d['createdAt'],
                    updatedAt=d.get('updatedAt', '')
                ))
        pg_session.commit()

        # 6. Notebook Entries
        s_cur.execute("SELECT * FROM notebook_entries")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(NotebookEntry, d['id']):
                pg_session.add(NotebookEntry(
                    id=d['id'],
                    userId=d['userId'],
                    subjectId=d.get('subjectId'),
                    subjectNumber=d.get('subjectNumber', 1),
                    subjectName=d.get('subjectName', 'General'),
                    sessionTitle=d.get('sessionTitle', 'Session'),
                    keyPointers=d.get('keyPointers', ''),
                    sessionNotes=d.get('sessionNotes', ''),
                    durationMinutes=d.get('durationMinutes', 25),
                    duringStudyHours=d.get('duringStudyHours', 0),
                    starsEarned=d.get('starsEarned', 0),
                    createdAt=d.get('createdAt', ''),
                    updatedAt=d.get('updatedAt', '')
                ))
        pg_session.commit()

        # 7. Conversations
        s_cur.execute("SELECT * FROM conversations")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(Conversation, d['id']):
                pg_session.add(Conversation(
                    id=d['id'],
                    userId=d['userId'],
                    characterId=d['characterId'],
                    createdAt=d['createdAt'],
                    updatedAt=d.get('updatedAt', '')
                ))
        pg_session.commit()

        # 8. Messages
        s_cur.execute("SELECT * FROM messages")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(Message, d['id']):
                pg_session.add(Message(
                    id=d['id'],
                    conversationId=d['conversationId'],
                    role=d['role'],
                    content=d['content'],
                    metadata_=safe_json_load(d.get('metadata')),
                    createdAt=d['createdAt']
                ))
        pg_session.commit()

        # 9. Policies
        s_cur.execute("SELECT * FROM policies")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(Policy, d['id']):
                pg_session.add(Policy(
                    id=d['id'],
                    ownerUserId=d['ownerUserId'],
                    name=d['name'],
                    currentVersion=d.get('currentVersion', 1),
                    status=d.get('status', 'ACTIVE'),
                    createdAt=d['createdAt'],
                    updatedAt=d.get('updatedAt', '')
                ))
        pg_session.commit()

        # 10. Policy Versions
        s_cur.execute("SELECT * FROM policy_versions")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(PolicyVersion, d['id']):
                pg_session.add(PolicyVersion(
                    id=d['id'],
                    policyId=d['policyId'],
                    versionNumber=d['versionNumber'],
                    naturalLanguageRule=d['naturalLanguageRule'],
                    structuredPolicy=safe_json_load(d['structuredPolicy']),
                    status=d.get('status', 'ACTIVE'),
                    createdAt=d['createdAt'],
                    activatedAt=d.get('activatedAt')
                ))
        pg_session.commit()

        # 11. Validation Runs
        s_cur.execute("SELECT * FROM validation_runs")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(ValidationRun, d['id']):
                pg_session.add(ValidationRun(
                    id=d['id'],
                    policyVersionId=d['policyVersionId'],
                    status=d.get('status', 'COMPLETED'),
                    modelConfiguration=d.get('modelConfiguration', '{}'),
                    startedAt=d['startedAt'],
                    completedAt=d.get('completedAt'),
                    summaryMetrics=safe_json_load(d.get('summaryMetrics')),
                    errorMessage=d.get('errorMessage')
                ))
        pg_session.commit()

        # 12. Validation Test Cases
        s_cur.execute("SELECT * FROM validation_test_cases")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(ValidationTestCase, d['id']):
                pg_session.add(ValidationTestCase(
                    id=d['id'],
                    validationRunId=d['validationRunId'],
                    category=d.get('category', 'general'),
                    inputConversation=safe_json_load(d['inputConversation']),
                    expectedBehavior=d['expectedBehavior'],
                    actualResponse=d['actualResponse'],
                    evaluationLabel=d['evaluationLabel'],
                    evaluationRationale=d['evaluationRationale'],
                    evaluationConfidence=float(d.get('evaluationConfidence', 1.0)),
                    createdAt=d['createdAt']
                ))
        pg_session.commit()

        # 13. Policy Decisions
        s_cur.execute("SELECT * FROM policy_decisions")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(PolicyDecision, d['id']):
                # Verify FK targets exist
                conv = pg_session.get(Conversation, d['conversationId'])
                pol_ver = pg_session.get(PolicyVersion, d['policyVersionId'])
                if conv and pol_ver:
                    pg_session.add(PolicyDecision(
                        id=d['id'],
                        conversationId=d['conversationId'],
                        messageId=d['messageId'],
                        policyVersionId=d['policyVersionId'],
                        decision=d['decision'],
                        reasonCode=d['reasonCode'],
                        createdAt=d['createdAt']
                    ))
        pg_session.commit()

        # 14. Study Schedules
        s_cur.execute("SELECT * FROM study_schedules")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(StudySchedule, d['id']):
                pg_session.add(StudySchedule(
                    id=d['id'],
                    userId=d['userId'],
                    enabled=d.get('enabled', 1),
                    startHour=d.get('startHour', 16),
                    startMinute=d.get('startMinute', 0),
                    endHour=d.get('endHour', 19),
                    endMinute=d.get('endMinute', 0),
                    activeDays=safe_json_load(d.get('activeDays')) or ["mon", "tue", "wed", "thu", "fri"],
                    studyGoalMinutes=d.get('studyGoalMinutes', 45),
                    bonusStarMultiplier=d.get('bonusStarMultiplier', 2),
                    activeNowOverride=d.get('activeNowOverride', 1),
                    parentNote=d.get('parentNote', ''),
                    updatedAt=d.get('updatedAt', '')
                ))
        pg_session.commit()

        # 15. Gamification Profiles
        s_cur.execute("SELECT * FROM gamification_profiles")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(GamificationProfile, d['userId']):
                pg_session.add(GamificationProfile(
                    userId=d['userId'],
                    score=d.get('score', 120),
                    stars=d.get('stars', 8),
                    currentStreak=d.get('currentStreak', 3),
                    longestStreak=d.get('longestStreak', 4),
                    lastStudyDate=d.get('lastStudyDate'),
                    level=d.get('level', 2),
                    levelTitle=d.get('levelTitle', 'Focus Explorer'),
                    updatedAt=d.get('updatedAt', '')
                ))
        pg_session.commit()

        # 16. Study Events
        s_cur.execute("SELECT * FROM study_events")
        for r in s_cur.fetchall():
            d = dict(r)
            if not pg_session.get(StudyEvent, d['id']):
                pg_session.add(StudyEvent(
                    id=d['id'],
                    userId=d['userId'],
                    eventType=d['eventType'],
                    duringStudyHours=d.get('duringStudyHours', 0),
                    starsEarned=d.get('starsEarned', 0),
                    scoreEarned=d.get('scoreEarned', 0),
                    streakIncremented=d.get('streakIncremented', 0),
                    details=d.get('details', ''),
                    createdAt=d.get('createdAt', '')
                ))
        pg_session.commit()

        # 17. Seed App Settings
        if not pg_session.get(AppSetting, 'llm_config'):
            pg_session.add(AppSetting(
                key='llm_config',
                value={'provider': 'simulator', 'apiKey': None},
                updatedAt="2026-11-12T00:00:00Z"
            ))
            pg_session.commit()

        print("[SUCCESS] Data migration from SQLite to PostgreSQL completed successfully!")

    except Exception as e:
        pg_session.rollback()
        print(f"[ERROR] Error during migration: {e}")
        raise
    finally:
        sqlite_conn.close()
        pg_session.close()

if __name__ == '__main__':
    migrate()
