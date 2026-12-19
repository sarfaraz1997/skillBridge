const { spawn } = require('child_process');
const path = require('path');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function runService(name, cwd, args) {
  const proc = spawn(npmCmd, args, {
    cwd,
    stdio: 'inherit',
    shell: isWin,
    env: process.env,
  });

  proc.on('exit', (code, signal) => {
    if (signal) {
      console.log(`[${name}] exited with signal ${signal}`);
    } else if (code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return proc;
}

console.log('Starting SkillBridge backend & frontend...');
const backend = runService('backend', path.join(__dirname, '..', 'backend'), ['run', 'dev']);
const frontend = runService('frontend', path.join(__dirname, '..', 'frontend'), ['run', 'dev']);

function shutdown() {
  console.log('\nShutting down SkillBridge dev servers...');
  backend.kill('SIGTERM');
  frontend.kill('SIGTERM');
  setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
