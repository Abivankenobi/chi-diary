import pytest
import uuid
from backend.database import engine, SessionLocal, create_app_engine, check_db_health
from backend.models_orm import (
    User, Session as UserSession, Conversation, Message,
    NotebookEntry, StudySubject, AppSetting
)
from backend.utils import now_iso
from sqlalchemy import text

class TestPostgreSQLPersistence:
    """
    Comprehensive Phase 6 verification for persistent PostgreSQL storage:
    1. Create a user.
    2. Restart backend (dispose engine & recreate session).
    3. Verify that the user still exists.
    4. Create an interaction (conversation & messages).
    5. Restart backend again.
    6. Verify that the interaction still exists.
    7. Retrieve interaction history with ordered sequence.
    8. Delete an interaction.
    9. Verify that deletion persists across restart.
    10. Test database connection health and recovery.
    11. Verify foreign key constraints and cascading deletion behaviour.
    """

    test_user_id = f"test-user-{uuid.uuid4().hex[:8]}"
    test_conv_id = f"conv-test-{uuid.uuid4().hex[:8]}"
    test_msg_id = f"msg-test-{uuid.uuid4().hex[:8]}"

    def test_01_create_user(self):
        """Step 1: Create a user in PostgreSQL."""
        now = now_iso()
        with SessionLocal() as db:
            user = User(
                id=self.test_user_id,
                role='teen',
                displayName='Persistence Tester',
                email=f"{self.test_user_id}@test.local",
                passwordHash='mockhash:1234',
                avatar='🚀',
                gradeLevel='Grade 10',
                learningStyle='Kinesthetic',
                studyGoal='Verify PostgreSQL persistence',
                createdAt=now,
                updatedAt=now
            )
            db.add(user)
            db.commit()

    def test_02_and_03_backend_restart_and_verify_user_persists(self):
        """Step 2 & 3: Simulate backend restart and verify user still exists."""
        # Simulate complete FastAPI backend restart by disposing connection pool
        engine.dispose()

        fresh_engine = create_app_engine()
        with SessionLocal(bind=fresh_engine) as db:
            user = db.get(User, self.test_user_id)
            assert user is not None, "User must persist in PostgreSQL across backend restart"
            assert user.displayName == 'Persistence Tester'
            assert user.gradeLevel == 'Grade 10'
            assert user.studyGoal == 'Verify PostgreSQL persistence'

    def test_04_create_interaction(self):
        """Step 4: Create an interaction (conversation and message)."""
        now = now_iso()
        with SessionLocal() as db:
            conv = Conversation(
                id=self.test_conv_id,
                userId=self.test_user_id,
                characterId='nova',
                createdAt=now,
                updatedAt=now
            )
            db.add(conv)

            msg = Message(
                id=self.test_msg_id,
                conversationId=self.test_conv_id,
                role='user',
                content='Testing PostgreSQL persistence across restarts',
                metadata_={'testKey': 'verifiedValue', 'turn': 1},
                createdAt=now
            )
            db.add(msg)
            db.commit()

    def test_05_and_06_restart_and_verify_interaction_persists(self):
        """Step 5 & 6: Restart backend again and verify interaction persists."""
        engine.dispose()

        fresh_engine = create_app_engine()
        with SessionLocal(bind=fresh_engine) as db:
            conv = db.get(Conversation, self.test_conv_id)
            assert conv is not None, "Conversation must survive backend restart"
            assert conv.userId == self.test_user_id
            assert conv.characterId == 'nova'

            msg = db.get(Message, self.test_msg_id)
            assert msg is not None, "Message must survive backend restart"
            assert msg.content == 'Testing PostgreSQL persistence across restarts'
            assert msg.metadata_ == {'testKey': 'verifiedValue', 'turn': 1}

    def test_07_retrieve_interaction_history(self):
        """Step 7: Retrieve interaction history in chronological order."""
        now = now_iso()
        second_msg_id = f"msg-test-2-{uuid.uuid4().hex[:8]}"

        with SessionLocal() as db:
            bot_msg = Message(
                id=second_msg_id,
                conversationId=self.test_conv_id,
                role='assistant',
                content='I remember our previous conversation perfectly!',
                metadata_={'confidence': 0.98},
                createdAt=now
            )
            db.add(bot_msg)
            db.commit()

        # Retrieve history
        with SessionLocal() as db:
            history = db.query(Message).filter_by(conversationId=self.test_conv_id).order_by(Message.createdAt.asc()).all()
            assert len(history) >= 2
            assert history[0].role == 'user'
            assert history[1].role == 'assistant'
            assert history[1].content == 'I remember our previous conversation perfectly!'

    def test_08_and_09_delete_interaction_and_verify_persists(self):
        """Step 8 & 9: Delete an interaction and verify deletion persists across restart."""
        with SessionLocal() as db:
            msg = db.get(Message, self.test_msg_id)
            if msg:
                db.delete(msg)
                db.commit()

        engine.dispose()

        # Verify deletion persisted
        fresh_engine = create_app_engine()
        with SessionLocal(bind=fresh_engine) as db:
            deleted_msg = db.get(Message, self.test_msg_id)
            assert deleted_msg is None, "Deleted interaction must not exist after backend restart"

    def test_10_database_health_and_recovery(self):
        """Step 10: Test database health check and recovery after error."""
        health = check_db_health()
        assert health['status'] == 'healthy'
        assert health['database'] == 'postgresql'
        assert 'latencyMs' in health

        # Execute a failed query inside a transaction and ensure session recovers
        with SessionLocal() as db:
            with pytest.raises(Exception):
                db.execute(text("SELECT * FROM nonexistent_fault_table"))
            db.rollback()

            # Ensure subsequent query on the same session works normally
            res = db.execute(text("SELECT 1")).scalar()
            assert res == 1, "Session must recover gracefully after rollback"

    def test_11_foreign_key_constraints_and_cascading_deletion(self):
        """Step 11: Verify foreign key constraints and cascading deletion behaviour."""
        now = now_iso()
        cascade_user_id = f"user-cascade-{uuid.uuid4().hex[:8]}"
        cascade_conv_id = f"conv-cascade-{uuid.uuid4().hex[:8]}"
        cascade_msg_id = f"msg-cascade-{uuid.uuid4().hex[:8]}"
        cascade_sub_id = f"sub-cascade-{uuid.uuid4().hex[:8]}"

        with SessionLocal() as db:
            # 1. Create user with child conversation, message, and subject
            user = User(
                id=cascade_user_id,
                role='teen',
                displayName='Cascade Target',
                email=f"{cascade_user_id}@cascade.local",
                createdAt=now,
                updatedAt=now
            )
            db.add(user)

            conv = Conversation(
                id=cascade_conv_id,
                userId=cascade_user_id,
                characterId='moss',
                createdAt=now,
                updatedAt=now
            )
            db.add(conv)

            msg = Message(
                id=cascade_msg_id,
                conversationId=cascade_conv_id,
                role='user',
                content='This message will be cascaded',
                createdAt=now
            )
            db.add(msg)

            sub = StudySubject(
                id=cascade_sub_id,
                userId=cascade_user_id,
                subjectNumber=1,
                name='Cascade Math',
                targetGoal='Test cascade',
                color='emerald',
                createdAt=now,
                updatedAt=now
            )
            db.add(sub)
            db.commit()

        # 2. Delete the user
        with SessionLocal() as db:
            target_user = db.get(User, cascade_user_id)
            assert target_user is not None
            db.delete(target_user)
            db.commit()

        # 3. Verify that cascading delete purged child conversation, message, and subject
        with SessionLocal() as db:
            assert db.get(User, cascade_user_id) is None
            assert db.get(Conversation, cascade_conv_id) is None, "Conversation must be cascaded on user delete"
            assert db.get(Message, cascade_msg_id) is None, "Message must be cascaded on conversation delete"
            assert db.get(StudySubject, cascade_sub_id) is None, "StudySubject must be cascaded on user delete"
