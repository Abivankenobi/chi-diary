from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.database import init_db
from backend.routers import auth, character, diary, chat, policies, validation, settings, benchmark

app = FastAPI(
    title="ChiDiary Backend",
    description="Python FastAPI backend for CHI Student Research Competition Prototype",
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
app.include_router(chat.router)
app.include_router(policies.router)
app.include_router(validation.router)
app.include_router(settings.router)
app.include_router(benchmark.router)

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "chi-diary-python-backend"}

@app.get("/")
def root():
    return {"message": "ChiDiary Python FastAPI Backend is running."}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
