import sys
from pathlib import Path

# Ensure project root is in sys.path when running backend/main.py directly
_PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(_PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(_PROJECT_ROOT))

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import init_db, check_db_health
from backend.routers import auth, character, diary, chat, policies, validation, settings, benchmark, gamification, subjects, notebook, learning_journey, scaffold, parent_jailbreaks, textbooks

app = FastAPI(
    title="LearnQuest Backend",
    description="Python FastAPI backend for LearnQuest - Configurable, Game-Like AI Study Notebook with Adversarial Policy Validation and Gamified Study Hours",
    version="1.0.0"
)

# Enable CORS for local Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    init_db()

app.include_router(auth.router)
app.include_router(character.router)
app.include_router(diary.router)
app.include_router(notebook.router)
app.include_router(subjects.router)
app.include_router(chat.router)
app.include_router(policies.router)
app.include_router(validation.router)
app.include_router(settings.router)
app.include_router(benchmark.router)
app.include_router(gamification.router)
app.include_router(learning_journey.router)
app.include_router(scaffold.router)
app.include_router(parent_jailbreaks.router)
app.include_router(textbooks.router)

@app.get("/health")
@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "learnquest-python-backend"}

@app.get("/health/db")
@app.get("/api/health/db")
def health_db():
    return check_db_health()

@app.get("/")
def root():
    return {"message": "LearnQuest Python FastAPI Backend is running."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
