import fs from 'node:fs/promises';
import path from 'node:path';
import { PUBLIC_DIR, ROOT, ROUTES, routeToPublicPath } from './config.mjs';
import { writeJson } from './utils.mjs';

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function validateRoute(route) {
  const htmlPath = routeToPublicPath(route);
  const issues = [];

  if (!(await exists(htmlPath))) {
    issues.push({ type: 'missing-page', route, path: htmlPath });
    return issues;
  }

  const html = await fs.readFile(htmlPath, 'utf8');

  const cdnRefs =
    html.match(
      /(?:src|href|content|data-original)=["']https?:\/\/(?:static|thb|ws|neo)\.tildacdn\.com[^"']*["']/gi,
    ) ?? [];
  for (const ref of cdnRefs.slice(0, 5)) {
    issues.push({ type: 'unrewritten-cdn', route, ref });
  }

  const localRefs = html.match(/(?:href|src)=["'](\/(?:assets|vendor)\/[^"']+)["']/gi) ?? [];
  for (const match of localRefs) {
    const m = match.match(/["'](\/(?:assets|vendor)\/[^"']+)["']/i);
    if (!m) continue;
    const assetPath = m[1].split('?')[0];
    const diskPath = path.join(PUBLIC_DIR, assetPath.replace(/^\//, ''));
    if (!(await exists(diskPath))) {
      issues.push({ type: 'missing-asset', route, asset: assetPath });
    }
  }

  return issues;
}

async function main() {
  console.log('Validating mirrored site...\n');
  const allIssues = [];

  for (const route of ROUTES) {
    const issues = await validateRoute(route);
    if (issues.length) {
      console.log(`  ${route || '/'}: ${issues.length} issue(s)`);
      allIssues.push(...issues);
    } else {
      console.log(`  ${route || '/'}: ok`);
    }
  }

  await writeJson(path.join(ROOT, 'source', 'validation.json'), allIssues);

  const missingPages = allIssues.filter((i) => i.type === 'missing-page').length;
  const missingAssets = allIssues.filter((i) => i.type === 'missing-asset').length;
  const unrewritten = allIssues.filter((i) => i.type === 'unrewritten-cdn').length;

  console.log(`\nSummary: ${missingPages} missing pages, ${missingAssets} missing assets, ${unrewritten} CDN refs`);

  if (missingPages > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
