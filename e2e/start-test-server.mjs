import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const dbBase = path.join(process.cwd(), 'database', 'e2e-test.sqlite');
for (const suffix of ['', '-wal', '-shm']) {
  const filePath = `${dbBase}${suffix}`;
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

const port = process.env.PLAYWRIGHT_PORT || '3100';
const nextBin = path.join(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'next.cmd' : 'next'
);

const child = spawn(nextBin, ['dev', '-p', port, '-H', '127.0.0.1'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    NEXT_DIST_DIR: '.next-e2e',
    USE_SQLITE: 'true',
    SQLITE_DB_PATH: dbBase,
    NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${port}`
  }
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    child.kill(signal);
  });
}
