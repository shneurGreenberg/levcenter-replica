import fs from 'node:fs/promises';
import path from 'node:path';
import { PUBLIC_DIR, ROOT } from './config.mjs';
import { applyBasePath, collectHtmlFiles } from './utils.mjs';

const CSS_TAG = '<link rel="stylesheet" href="/vendor/mobile-fix.css">';
const JS_TAG = '<script src="/vendor/mobile-fix.js" defer></script>';
const CSS_MARKER = 'mobile-fix.css';
const JS_MARKER = 'mobile-fix.js';

function injectMobileFix(html) {
  let out = html;
  if (!out.includes(CSS_MARKER)) {
    out = out.replace('</head>', ` ${CSS_TAG}</head>`);
  }
  if (!out.includes(JS_MARKER)) {
    out = out.replace('</body>', ` ${JS_TAG}</body>`);
  }
  return out;
}

async function main() {
  const basePath = process.env.BASE_PATH ?? '';
  const htmlFiles = await collectHtmlFiles(PUBLIC_DIR);
  let updated = 0;

  for (const file of htmlFiles) {
    const original = await fs.readFile(file, 'utf8');
    let next = injectMobileFix(original);
    if (basePath) {
      next = applyBasePath(next, basePath);
    }
    if (next !== original) {
      await fs.writeFile(file, next);
      updated += 1;
    }
    console.log(`  ${path.relative(ROOT, file)}`);
  }

  console.log(`\nInjected mobile fix into ${updated}/${htmlFiles.length} pages.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
