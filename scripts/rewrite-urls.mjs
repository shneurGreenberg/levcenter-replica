import fs from 'node:fs/promises';
import path from 'node:path';
import {
  MANIFEST_PATH,
  PUBLIC_DIR,
  ROOT,
  ROUTES,
  TILDA_VENDOR_FILES,
  routeToPublicPath,
  routeToSourcePath,
} from './config.mjs';
import {
  applyBasePath,
  ensureDir,
  extractAssetUrls,
  readJson,
  rewriteInternalLinks,
  vendorFileToWebPath,
  writeFileEnsured,
} from './utils.mjs';

const CDN_BASE = 'https://static.tildacdn.com';
const BASE_PATH = process.env.BASE_PATH ?? '';

function buildReplacementMap(manifest) {
  const map = new Map();
  for (const [remote, info] of Object.entries(manifest.assets ?? {})) {
    if (info.web) {
      map.set(remote, info.web);
      map.set(remote.replace('https://', 'http://'), info.web);
      map.set(remote.replace('https://', '//'), info.web);
    }
  }
  for (const file of TILDA_VENDOR_FILES) {
    const remote = `${CDN_BASE}/${file}`;
    const web = vendorFileToWebPath(file);
    map.set(remote, web);
    map.set(remote.replace('https://', '//'), web);
  }
  return [...map.entries()].sort((a, b) => b[0].length - a[0].length);
}

function applyReplacements(content, replacements) {
  let out = content;
  for (const [from, to] of replacements) {
    out = out.split(from).join(to);
  }
  return out;
}

async function rewritePage(route, replacements) {
  const srcPath = routeToSourcePath(route);
  const destPath = routeToPublicPath(route);
  let html = await fs.readFile(srcPath, 'utf8');

  html = rewriteInternalLinks(html);
  html = applyReplacements(html, replacements);
  if (BASE_PATH) {
    html = applyBasePath(html, BASE_PATH);
  }

  const remaining = extractAssetUrls(html).filter((u) => /tildacdn\.com/.test(u));
  if (remaining.length > 0) {
    console.warn(`  ${route || '/'}: ${remaining.length} unresolved CDN refs`);
  }

  await writeFileEnsured(destPath, html);
  return destPath;
}

async function writeDeployConfig() {
  const vercelJson = {
    cleanUrls: false,
    trailingSlash: false,
    headers: [
      {
        source: '/assets/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/vendor/(.*)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ],
  };

  await writeFileEnsured(path.join(PUBLIC_DIR, 'vercel.json'), JSON.stringify(vercelJson, null, 2));

  const redirects = ROUTES.filter((r) => r !== '/')
    .flatMap((route) => [`${route} ${route}/index.html 200`, `${route}/ ${route}/index.html 200`])
    .join('\n');
  await writeFileEnsured(path.join(PUBLIC_DIR, '_redirects'), `${redirects}\n`);
  await writeFileEnsured(path.join(PUBLIC_DIR, '.nojekyll'), '');
}

async function main() {
  console.log('Rewriting URLs into public/...\n');
  if (BASE_PATH) {
    console.log(`Base path: ${BASE_PATH}\n`);
  }

  const manifest = await readJson(MANIFEST_PATH, { assets: {} });
  const replacements = buildReplacementMap(manifest);

  await ensureDir(PUBLIC_DIR);

  for (const route of ROUTES) {
    const dest = await rewritePage(route, replacements);
    console.log(`  ${route || '/'} -> ${path.relative(ROOT, dest)}`);
  }

  await writeDeployConfig();
  console.log('\nWrote deploy config (vercel.json, _redirects, .nojekyll)');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
