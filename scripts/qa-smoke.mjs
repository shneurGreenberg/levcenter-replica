import { ROUTES } from './config.mjs';

const BASE = process.env.QA_BASE ?? 'http://localhost:3000';
const MINIMAL_ROUTES = new Set(['/onetime-en', '/recurrent-en']);

async function checkRoute(route) {
  const url = route === '/' ? BASE : `${BASE}${route}`;
  const response = await fetch(url);
  const html = await response.text();
  const isMinimal = MINIMAL_ROUTES.has(route);
  const checks = {
    route,
    status: response.status,
    hasTitle: /<title>[^<]+<\/title>/i.test(html),
    hasHeader: /t-header|t967|t450/.test(html),
    hasAllrecords: /id="allrecords"/.test(html),
    hasLocalAssets: /\/assets\/static\.tildacdn\.com/.test(html),
    hasVendor: /\/vendor\/tilda\//.test(html),
    noRemoteCdn:
      !/(?:src|href)=["']https?:\/\/(?:static|thb|ws|neo)\.tildacdn\.com/.test(html),
    formsKey: /data-tilda-formskey/.test(html),
  };
  checks.pass =
    checks.status === 200 &&
    checks.hasTitle &&
    (checks.hasHeader || (isMinimal && checks.hasAllrecords)) &&
    checks.hasLocalAssets &&
    checks.hasVendor &&
    checks.noRemoteCdn &&
    checks.formsKey;
  return checks;
}

async function main() {
  console.log(`QA smoke test against ${BASE}\n`);
  const results = [];
  for (const route of ROUTES) {
    const result = await checkRoute(route);
    results.push(result);
    console.log(
      `${result.pass ? 'PASS' : 'FAIL'} ${route || '/'} (${result.status})` +
        (result.pass ? '' : ` — ${Object.entries(result).filter(([k, v]) => !v && k !== 'route' && k !== 'status' && k !== 'pass').map(([k]) => k).join(', ')}`),
    );
  }

  const passed = results.filter((r) => r.pass).length;
  console.log(`\n${passed}/${results.length} pages passed`);
  process.exit(passed === results.length ? 0 : 1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
