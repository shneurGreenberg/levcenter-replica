import fs from 'node:fs/promises';
import path from 'node:path';
import { BASE_URL, ROUTES, routeToSourcePath, SOURCE_DIR } from './config.mjs';
import { ensureDir, fetchWithRetry, normalizeHtml, writeFileEnsured } from './utils.mjs';

async function crawlRoute(route) {
  const url = route === '/' ? BASE_URL : `${BASE_URL}${route}`;
  const response = await fetchWithRetry(url);
  const html = normalizeHtml(await response.text());
  const outPath = routeToSourcePath(route);
  await writeFileEnsured(outPath, html);
  return { route, outPath, bytes: html.length };
}

async function main() {
  console.log(`Crawling ${ROUTES.length} pages from ${BASE_URL}...\n`);
  await ensureDir(SOURCE_DIR);

  const results = [];
  for (const route of ROUTES) {
    process.stdout.write(`  ${route || '/'} ... `);
    try {
      const result = await crawlRoute(route);
      results.push(result);
      console.log(`ok (${result.bytes} bytes)`);
    } catch (error) {
      console.log('FAILED');
      console.error(`    ${error.message}`);
      process.exitCode = 1;
    }
  }

  await writeFileEnsured(
    path.join(SOURCE_DIR, '..', 'crawl-report.json'),
    JSON.stringify({ crawledAt: new Date().toISOString(), results }, null, 2),
  );

  console.log(`\nSaved ${results.length} pages to source/pages/`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
