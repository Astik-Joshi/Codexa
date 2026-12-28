// Capture Next.js build errors
import { spawn } from 'child_process';
import path from 'path';

const workDir = path.join(process.cwd(), 'packages', 'frontend');

const buildProcess = spawn('next', ['build'], {
  cwd: workDir,
  env: { ...process.env, NODE_ENV: 'production' },
  stdio: ['pipe', 'pipe', 'ipc']
});

let stdout = '';
let stderr = '';

buildProcess.stdout.on('data', (data) => {
  stdout += data.toString();
});

buildProcess.stderr.on('data', (data) => {
  stderr += data.toString();
});

buildProcess.on('close', (code) => {
  console.log('Exit code:', code);
  console.log('--- STDOUT (first 3000 chars) ---');
  console.log(stdout.substring(0, 3000));
  console.log('--- STDERR (first 3000 chars) ---');
  console.log(stderr.substring(0, 3000));
});

buildProcess.on('error', (err) => {
  console.log('Process error:', err);
});