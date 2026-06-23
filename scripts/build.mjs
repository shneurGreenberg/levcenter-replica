import { spawn } from 'node:child_process';
import path from 'node:path';
import { ROOT } from './config.mjs';

const steps = [
  ['crawl-pages.mjs', 'Crawl live pages'],
  ['download-assets.mjs', 'Download & localize assets'],
  ['rewrite-urls.mjs', 'Rewrite URLs into public/'],
  ['inject-mobile-fix.mjs', 'Inject mobile viewport fixes'],
  ['validate-links.mjs', 'Validate links'],
];

async function runStep(script, label) {
  console.log(`\n=== ${label} ===\n`);
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'scripts', script)], {
      cwd: ROOT,
      stdio: 'inherit',
    });
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${script} exited ${code}`))));
  });
}

async function main() {
  for (const [script, label] of steps) {
    await runStep(script, label);
  }
  console.log('\n=== Build complete ===');
  console.log('Run: npm run serve');
  console.log('Open: http://localhost:3000');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
