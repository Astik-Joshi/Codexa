// Try running next build with error output capture
import { execSync } from 'child_process';
import path from 'path';

const workDir = path.join(process.cwd(), 'packages', 'frontend');

try {
  // Set NODE_ENV to trigger production build
  process.env.NODE_ENV = 'production';

  const output = execSync('next build', {
    cwd: workDir,
    timeout: 120000,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'ignore']
  });
  console.log('Build succeeded!');
  console.log(output);
} catch (e) {
  console.log('Build failed!');
  console.log('STDOUT:', e.stdout ? e.stdout.substring(0, 2000) : 'none');
  console.log('STDERR:', e.stderr ? e.stderr.substring(0, 2000) : 'none');
  if (e.status) console.log('Exit code:', e.status);
}