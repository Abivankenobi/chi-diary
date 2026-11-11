import subprocess
import sys
import time
import os
import signal

print("=" * 60)
print("  Starting GrowWithMe: AI Study Notebook & Policy Engine")
print("=" * 60)

backend_proc = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"],
    shell=False
)
print("🐍 [Backend] Python FastAPI started on http://127.0.0.1:8000")

time.sleep(1)

npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"
frontend_proc = subprocess.Popen(
    [npm_cmd, "run", "dev:next"],
    shell=False
)
print("⚛️ [Frontend] Next.js starting on http://localhost:3000")

def shutdown(sig, frame):
    print("\n🛑 Shutting down GrowWithMe services...")
    backend_proc.terminate()
    frontend_proc.terminate()
    sys.exit(0)

signal.signal(signal.SIGINT, shutdown)
if hasattr(signal, 'SIGTERM'):
    signal.signal(signal.SIGTERM, shutdown)

try:
    frontend_proc.wait()
except KeyboardInterrupt:
    shutdown(None, None)
