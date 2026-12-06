const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

console.log('🚀 [LearnQuest] Starting Full-Stack Development Environment...');

function checkPort(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/health`, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(res.statusCode === 200 && (parsed.service === 'learnquest-python-backend' || parsed.status === 'ok'));
        } catch {
          resolve(res.statusCode === 200);
        }
      });
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

function getPythonCommand() {
  const venvBin = process.platform === 'win32'
    ? path.join(process.cwd(), 'venv', 'Scripts', 'python.exe')
    : path.join(process.cwd(), 'venv', 'bin', 'python');
  if (fs.existsSync(venvBin)) {
    return venvBin;
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

const nodeMajor = parseInt(process.versions.node.split('.')[0], 10);
if (nodeMajor < 22) {
  console.warn(`\n⚠️  [LearnQuest] Node.js ${process.version} detected!`);
  console.warn(`   better-sqlite3 v13 requires Node.js >= 22.`);
  console.warn(`   Running on Node ${nodeMajor} will cause native Segmentation Faults (crash on /api/auth/me).`);
  console.warn(`   👉 Please run: nvm use 24 (or nvm use 22)\n`);
}

async function start() {
  const isPythonRunning = await checkPort(8000);
  let pythonProc = null;

  if (isPythonRunning) {
    console.log('✅ [Backend] Python FastAPI backend is already running on http://127.0.0.1:8000');
  } else {
    console.log('🐍 [Backend] Launching Python FastAPI server on http://127.0.0.1:8000...');
    const pythonCmd = getPythonCommand();
    pythonProc = spawn(pythonCmd, ['-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', '8000', '--reload'], {
      stdio: 'inherit',
      shell: process.platform === 'win32',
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
    shell: process.platform === 'win32',
  });

  let isTerminating = false;
  const cleanup = (exitCode = 0) => {
    if (isTerminating) return;
    isTerminating = true;
    console.log('\n🛑 [LearnQuest] Shutting down services...');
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
    process.exit(exitCode);
  };

  nextProc.on('exit', (code, signal) => {
    if (code === 139 || signal === 'SIGSEGV') {
      console.error('\n💥 [Frontend] Next.js crashed with Segmentation Fault (SIGSEGV).');
      console.error('   This is caused by better-sqlite3 v13 running on Node.js < 22.');
      console.error('   👉 Fix: Switch to Node 24 by running: nvm use 24\n');
    } else if (code !== 0 && code !== null) {
      console.error(`\n⚠️  [Frontend] Next.js exited with code ${code} (${signal || 'no signal'})`);
    }
    cleanup(code || 0);
  });

  process.on('SIGINT', () => cleanup(0));
  process.on('SIGTERM', () => cleanup(0));
}

start();
