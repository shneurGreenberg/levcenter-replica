import { spawn } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './config.mjs';

const child = spawn(process.execPath, [path.join(ROOT, 'scripts', 'build.mjs')], {
  cwd: ROOT,
  stdio: 'inherit',
});

child.on('exit', (code) => process.exit(code ?? 1));
