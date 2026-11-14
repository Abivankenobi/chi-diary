import subprocess
import sys
import time
import os
import signal
import socket
import urllib.request

print("=" * 60)
print("  Starting GrowWithMe: AI Study Notebook & Policy Engine")
print("=" * 60)

def is_port_in_use(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(('127.0.0.1', port))
            return False
        except OSError:
            return True

def is_backend_healthy(port: int) -> bool:
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(f"http://127.0.0.1:{port}/health", timeout=1.5) as r:
            return r.status == 200
    except Exception:
        return False

# 1. Determine Backend Port
backend_port = 8000
backend_proc = None

if is_backend_healthy(backend_port):
    print(f"✅ [Backend] Existing Python FastAPI is already running on http://127.0.0.1:{backend_port}")
elif is_port_in_use(backend_port):
    print(f"⚠️ [Backend] Port {backend_port} is in use by another process. Finding alternative port...")
    candidate = 8001
    while is_port_in_use(candidate) and candidate < 8010:
        candidate += 1
    backend_port = candidate
    print(f"🐍 [Backend] Launching Python FastAPI on alternative port http://127.0.0.1:{backend_port}...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", str(backend_port), "--reload"],
        shell=False
    )
else:
    print(f"🐍 [Backend] Launching Python FastAPI on http://127.0.0.1:{backend_port}...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", str(backend_port), "--reload"],
        shell=False
    )

time.sleep(1.5)

if backend_proc and backend_proc.poll() is not None:
    print(f"❌ [Backend] FastAPI failed to start (exit code {backend_proc.returncode}). Check output above.")
    sys.exit(1)

# 2. Launch Next.js with configured BACKEND_URL
env = os.environ.copy()
env['BACKEND_URL'] = f"http://127.0.0.1:{backend_port}"

npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"
frontend_proc = subprocess.Popen(
    [npm_cmd, "run", "dev:next"],
    env=env,
    shell=False
)
print(f"⚛️ [Frontend] Next.js starting on http://localhost:3000 (Proxying /api -> http://127.0.0.1:{backend_port})")

def shutdown(sig=None, frame=None):
    print("\n🛑 Shutting down GrowWithMe services...")
    if backend_proc and backend_proc.poll() is None:
        backend_proc.terminate()
    if frontend_proc and frontend_proc.poll() is None:
        frontend_proc.terminate()
    sys.exit(0)

signal.signal(signal.SIGINT, shutdown)
if hasattr(signal, 'SIGTERM'):
    signal.signal(signal.SIGTERM, shutdown)

try:
    while True:
        time.sleep(0.5)
        if frontend_proc.poll() is not None:
            break
        if backend_proc and backend_proc.poll() is not None:
            print(f"\n⚠️ [Backend] FastAPI backend exited unexpectedly (code {backend_proc.returncode}).")
            shutdown()
except KeyboardInterrupt:
    shutdown(None, None)

