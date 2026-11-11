import pytest
import os
from backend.database import init_db
from backend.llm.provider import set_runtime_llm_config

TEST_DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'data', 'test_chi.db')
os.environ['CHI_DB_PATH'] = TEST_DB_PATH

@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    # Use deterministic local simulation engine during automated unit tests
    set_runtime_llm_config('simulator')
    # Remove stale test db if exists
    if os.path.exists(TEST_DB_PATH):
        try:
            os.remove(TEST_DB_PATH)
        except Exception:
            pass

    init_db()
    yield

    # Teardown
    if os.path.exists(TEST_DB_PATH):
        try:
            os.remove(TEST_DB_PATH)
        except Exception:
            pass
