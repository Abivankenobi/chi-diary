const { spawn } = require('child_process');
const http = require('http');

console.log('🚀 [GrowWithMe] Starting Full-Stack Development Environment...');

function checkPort(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/health`, () => resolve(true));
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function start() {
  const isPythonRunning = await checkPort(8000);
  let pythonProc = null;

  if (isPythonRunning) {
    console.log('✅ [Backend] Python FastAPI backend is already running on http://127.0.0.1:8000');
  } else {
    console.log('🐍 [Backend] Launching Python FastAPI server on http://127.0.0.1:8000...');
    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    pythonProc = spawn(pythonCmd, ['-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', '8000', '--reload'], {
      stdio: 'inherit',
      shell: true,
    });

    pythonProc.on('error', (err) => {
      console.warn('⚠️ [Backend] Could not start Python process:', err.message);
      console.log('ℹ️ [Backend] Falling back to Next.js native API handlers.');
    });
  }

  console.log('⚛️ [Frontend] Launching Next.js frontend on http://localhost:3000...');
  const nextCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const nextProc = spawn(nextCmd, ['next', 'dev'], {
    stdio: 'inherit',
    shell: true,
  });

  const cleanup = () => {
    console.log('\n🛑 [GrowWithMe] Shutting down services...');
    if (pythonProc) {
      try {
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', pythonProc.pid.toString(), '/f', '/t']);
        } else {
          pythonProc.kill('SIGTERM');
        }
      } catch {}
    }
    if (nextProc) {
      try {
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', nextProc.pid.toString(), '/f', '/t']);
        } else {
          nextProc.kill('SIGTERM');
        }
      } catch {}
    }
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);
  process.on('exit', cleanup);
}

start();
