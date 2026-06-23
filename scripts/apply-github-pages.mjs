import fs from 'node:fs/promises';
import path from 'node:path';
import { PUBLIC_DIR, ROOT } from './config.mjs';
import { applyBasePath, collectHtmlFiles } from './utils.mjs';

const BASE_PATH = process.env.BASE_PATH;
if (!BASE_PATH) {
  console.error('BASE_PATH is required');
  process.exit(1);
}

async function collectAssetFiles(dir, extensions) {
  const files = [];
  async function walk(current) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (extensions.some((ext) => entry.name.endsWith(ext))) files.push(full);
    }
  }
  await walk(dir);
  return files;
}

async function main() {
  console.log(`Applying GitHub Pages base path: ${BASE_PATH}\n`);
  const htmlFiles = await collectHtmlFiles(PUBLIC_DIR);
  const cssFiles = await collectAssetFiles(PUBLIC_DIR, ['.css']);
  const jsFiles = await collectAssetFiles(path.join(PUBLIC_DIR, 'vendor'), ['.js']);

  for (const file of [...htmlFiles, ...cssFiles, ...jsFiles]) {
    const original = await fs.readFile(file, 'utf8');
    const updated = applyBasePath(original, BASE_PATH);
    if (updated !== original) {
      await fs.writeFile(file, updated);
    }
    console.log(`  ${path.relative(ROOT, file)}`);
  }

  await fs.writeFile(path.join(PUBLIC_DIR, '.nojekyll'), '');
  console.log('\nDone.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
