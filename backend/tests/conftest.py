import os
import tempfile
import pytest

TEST_DB_PATH = os.path.join(
    tempfile.gettempdir(), f"learnquest_pytest_{os.getpid()}.db"
)
# MUST be set before importing backend.database so tests never touch live PostgreSQL or data/chi.db
os.environ['DATABASE_URL'] = f'sqlite:///{TEST_DB_PATH}'
os.environ['CHI_DB_PATH'] = TEST_DB_PATH
os.environ['GEMINI_API_KEY'] = ''
os.environ['OPENAI_API_KEY'] = ''

from backend.database import SessionLocal, engine, init_db, seed_defaults  # noqa: E402
from backend.learning_journey import init_learning_journey_for_user  # noqa: E402
from backend.llm.provider import set_runtime_llm_config  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    init_db()
    with SessionLocal() as db:
        seed_defaults(db)
        db.commit()
    set_runtime_llm_config('simulator')
    init_learning_journey_for_user('teen-1')
    yield

    engine.dispose()
    for suffix in ('', '-wal', '-shm'):
        path = f'{TEST_DB_PATH}{suffix}'
        if os.path.exists(path):
            try:
                os.remove(path)
            except Exception:
                pass
