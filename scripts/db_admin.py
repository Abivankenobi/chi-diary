#!/usr/bin/env python3
"""
LearnQuest Database Administration CLI
Provides safe, explicit tools for database inspection, history clearing, resets, backups, and restores.
Never exposes unauthenticated web endpoints.
"""

import os
import sys
import argparse
import subprocess
import json
from datetime import datetime

# Ensure project root is in sys.path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from dotenv import load_dotenv
load_dotenv()

from backend.database import engine, get_database_url, SessionLocal, init_db, check_db_health
from backend.models_orm import (
    Base, User, Session as UserSession, CharacterPreference, DiaryEntry,
    StudySubject, NotebookEntry, Conversation, Message,
    Policy, PolicyVersion, ValidationRun, ValidationTestCase,
    PolicyDecision, StudySchedule, GamificationProfile, StudyEvent, AppSetting
)

def inspect_db():
    print("=" * 60)
    print("  LearnQuest PostgreSQL Database Inspection")
    print("=" * 60)

    health = check_db_health()
    print(f"Health Status: {health.get('status')} | Engine: {health.get('database')} | Latency: {health.get('latencyMs')}ms")
    print(f"Connection URL: {get_database_url()}")
    print("-" * 60)

    with SessionLocal() as db:
        models = [
            ("Users", User),
            ("Active Sessions", UserSession),
            ("Study Subjects", StudySubject),
            ("Notebook Entries", NotebookEntry),
            ("Conversations", Conversation),
            ("Chat Messages", Message),
            ("Parent Policies", Policy),
            ("Policy Versions", PolicyVersion),
            ("Validation Runs", ValidationRun),
            ("Policy Decisions", PolicyDecision),
            ("Study Schedules", StudySchedule),
            ("Gamification Profiles", GamificationProfile),
            ("Study Events", StudyEvent),
            ("App Settings", AppSetting),
        ]

        print("Table Row Counts:")
        for name, model in models:
            cnt = db.query(model).count()
            print(f"  - {name:24s}: {cnt:5d} records")

        print("-" * 60)
        print("Registered Users:")
        users = db.query(User).all()
        for u in users:
            role_icon = "[Parent]" if u.role == "parent" else "[Teen]"
            family = f"Family Code: {u.familyCode}" if u.familyCode else "No Family"
            print(f"  [{u.id}] {u.displayName} ({u.email or 'no email'}) - {role_icon} | {family}")

        print("-" * 60)
        print("Recent Conversations:")
        convs = db.query(Conversation).order_by(Conversation.updatedAt.desc()).limit(5).all()
        if not convs:
            print("  (No conversations recorded)")
        for c in convs:
            msg_count = db.query(Message).filter_by(conversationId=c.id).count()
            print(f"  [{c.id}] User: {c.userId} | Companion: {c.characterId} | Messages: {msg_count} | Updated: {c.updatedAt}")

    print("=" * 60)

def clear_interactions(confirm: bool = False):
    print("=" * 60)
    print("  CAUTION: Clear Interaction History")
    print("=" * 60)
    print("This will remove all Chat Messages, Conversations, and Policy Decisions.")
    print("User accounts, credentials, policies, subjects, and gamification will be PRESERVED.")

    if not confirm:
        val = input("\nType 'CLEAR' to confirm clearing interaction history: ").strip()
        if val != 'CLEAR':
            print("Aborted. No records were deleted.")
            return

    with SessionLocal() as db:
        dec_cnt = db.query(PolicyDecision).delete()
        msg_cnt = db.query(Message).delete()
        conv_cnt = db.query(Conversation).delete()
        db.commit()

    print(f"\n[SUCCESS] Cleared {msg_cnt} messages, {conv_cnt} conversations, and {dec_cnt} policy decisions.")

def reset_database(confirm: bool = False):
    print("=" * 60)
    print("  DANGER: Full Development Database Reset")
    print("=" * 60)
    print("This operation will DROP ALL TABLES and ERASE ALL DATA in PostgreSQL.")
    print("It will recreate the schema and re-seed the default demo accounts.")

    if not confirm:
        val = input("\nType 'RESET-DEV-DB' to confirm complete database reset: ").strip()
        if val != 'RESET-DEV-DB':
            print("Aborted. Database was not modified.")
            return

    print("\nDropping all tables...")
    Base.metadata.drop_all(bind=engine)
    print("Recreating tables from SQLAlchemy ORM metadata...")
    Base.metadata.create_all(bind=engine)
    print("Seeding default accounts (Jordan, Alex, Subjects 1-6, default policy)...")
    init_db()
    print("[SUCCESS] Development database has been completely reset and initialized.")

def backup_database(filepath: str):
    db_url = get_database_url()
    if not filepath:
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filepath = os.path.join(os.getcwd(), f"backup_learnquest_{timestamp}.json")

    print(f"Backing up database to JSON snapshot: {filepath}...")
    snapshot = {}

    with SessionLocal() as db:
        snapshot["users"] = [u.to_dict() for u in db.query(User).all()]
        snapshot["character_preferences"] = [cp.to_dict() for cp in db.query(CharacterPreference).all()]
        snapshot["study_subjects"] = [s.to_dict() for s in db.query(StudySubject).all()]
        snapshot["notebook_entries"] = [n.to_dict() for n in db.query(NotebookEntry).all()]
        snapshot["conversations"] = [c.to_dict() for c in db.query(Conversation).all()]
        snapshot["messages"] = [m.to_dict() for m in db.query(Message).all()]
        snapshot["policies"] = [p.to_dict() for p in db.query(Policy).all()]
        snapshot["policy_versions"] = [pv.to_dict() for pv in db.query(PolicyVersion).all()]
        snapshot["validation_runs"] = [vr.to_dict() for vr in db.query(ValidationRun).all()]
        snapshot["validation_test_cases"] = [vtc.to_dict() for vtc in db.query(ValidationTestCase).all()]
        snapshot["policy_decisions"] = [pd.to_dict() for pd in db.query(PolicyDecision).all()]
        snapshot["study_schedules"] = [ss.to_dict() for ss in db.query(StudySchedule).all()]
        snapshot["gamification_profiles"] = [gp.to_dict() for gp in db.query(GamificationProfile).all()]
        snapshot["study_events"] = [se.to_dict() for se in db.query(StudyEvent).all()]
        snapshot["app_settings"] = [app_s.to_dict() for app_s in db.query(AppSetting).all()]

    with open(filepath, 'w', encoding='utf-8') as f:
        json.dump(snapshot, f, indent=2)

    print(f"[SUCCESS] Database backup saved ({len(snapshot['users'])} users, {len(snapshot['messages'])} messages).")

def restore_database(filepath: str, confirm: bool = False):
    if not os.path.exists(filepath):
        print(f"Error: File not found: {filepath}")
        return

    if not confirm:
        val = input(f"Type 'RESTORE' to overwrite database with {filepath}: ").strip()
        if val != 'RESTORE':
            print("Aborted.")
            return

    with open(filepath, 'r', encoding='utf-8') as f:
        snapshot = json.load(f)

    with SessionLocal() as db:
        # Restore users
        for u in snapshot.get("users", []):
            if not db.get(User, u['id']):
                db.add(User(**u))
        db.commit()

        # Restore policies
        for p in snapshot.get("policies", []):
            if not db.get(Policy, p['id']):
                db.add(Policy(**p))
        db.commit()

        for pv in snapshot.get("policy_versions", []):
            if not db.get(PolicyVersion, pv['id']):
                db.add(PolicyVersion(**pv))
        db.commit()

        # Restore conversations and messages
        for c in snapshot.get("conversations", []):
            if not db.get(Conversation, c['id']):
                db.add(Conversation(**c))
        db.commit()

        for m in snapshot.get("messages", []):
            if not db.get(Message, m['id']):
                db.add(Message(
                    id=m['id'],
                    conversationId=m['conversationId'],
                    role=m['role'],
                    content=m['content'],
                    metadata_=m.get('metadata'),
                    createdAt=m['createdAt']
                ))
        db.commit()

    print(f"[SUCCESS] Database restored from {filepath}.")

def main():
    parser = argparse.ArgumentParser(description="LearnQuest Database Administration CLI")
    subparsers = parser.add_subparsers(dest="command", required=True)

    subparsers.add_parser("inspect", help="Inspect database connectivity and record counts")

    clear_p = subparsers.add_parser("clear-interactions", help="Clear chat messages and conversations")
    clear_p.add_argument("--confirm", action="store_true", help="Bypass confirmation prompt")

    reset_p = subparsers.add_parser("reset", help="Completely reset development database")
    reset_p.add_argument("--confirm", action="store_true", help="Bypass confirmation prompt")

    backup_p = subparsers.add_parser("backup", help="Create a JSON snapshot backup")
    backup_p.add_argument("--file", default="", help="Backup output path")

    restore_p = subparsers.add_parser("restore", help="Restore database from snapshot")
    restore_p.add_argument("file", help="Path to backup snapshot JSON")
    restore_p.add_argument("--confirm", action="store_true", help="Bypass confirmation prompt")

    args = parser.parse_args()

    if args.command == "inspect":
        inspect_db()
    elif args.command == "clear-interactions":
        clear_interactions(args.confirm)
    elif args.command == "reset":
        reset_database(args.confirm)
    elif args.command == "backup":
        backup_database(args.file)
    elif args.command == "restore":
        restore_database(args.file, args.confirm)

if __name__ == "__main__":
    main()
