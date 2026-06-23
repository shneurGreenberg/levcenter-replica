import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ASSETS_DIR,
  CDN_HOSTS,
  MANIFEST_PATH,
  ROOT,
  SOURCE_DIR,
  TILDA_VENDOR_FILES,
  VENDOR_DIR,
} from './config.mjs';
import {
  collectHtmlFiles,
  ensureDir,
  extractAssetUrls,
  fetchWithRetry,
  isTildaCdnUrl,
  localAssetToWebPath,
  normalizeAssetUrl,
  readJson,
  urlToLocalAssetPath,
  writeJson,
} from './utils.mjs';

const CDN_BASE = 'https://static.tildacdn.com';
const cssQueue = new Set();
const manifest = {};

async function downloadBinary(url, destPath) {
  await ensureDir(path.dirname(destPath));
  const response = await fetchWithRetry(url);
  const buffer = Buffer.from(await response.arrayBuffer());
  await fs.writeFile(destPath, buffer);
  return buffer.length;
}

async function downloadText(url, destPath) {
  await ensureDir(path.dirname(destPath));
  const response = await fetchWithRetry(url);
  const text = await response.text();
  await fs.writeFile(destPath, text, 'utf8');
  if (destPath.endsWith('.css')) cssQueue.add(destPath);
  return text;
}

async function registerAndDownload(url) {
  const normalized = normalizeAssetUrl(url);
  if (!isTildaCdnUrl(normalized)) return;

  const rel = urlToLocalAssetPath(normalized);
  const dest = path.join(ASSETS_DIR, rel);
  const web = localAssetToWebPath(rel);

  if (manifest[normalized]?.local) return;

  try {
    const size = normalized.endsWith('.css')
      ? (await downloadText(normalized, dest)).length
      : await downloadBinary(normalized, dest);
    manifest[normalized] = { local: rel, web, size };
    process.stdout.write('.');
  } catch (error) {
    manifest[normalized] = { error: String(error) };
    process.stdout.write('x');
  }
}

async function downloadVendorFiles() {
  console.log('\nVendor bundles:');
  await ensureDir(VENDOR_DIR);
  for (const file of TILDA_VENDOR_FILES) {
    const url = `${CDN_BASE}/${file}`;
    const dest = path.join(VENDOR_DIR, path.basename(file));
    process.stdout.write(`  ${path.basename(file)} ... `);
    try {
      await downloadText(url, dest);
      manifest[url] = {
        local: path.join('vendor/tilda', path.basename(file)),
        web: `/vendor/tilda/${path.basename(file)}`,
      };
      console.log('ok');
    } catch (error) {
      console.log('FAILED');
      manifest[url] = { error: String(error) };
    }
  }
}

async function processCssAssets() {
  console.log('\nScanning CSS for nested assets...');
  const processed = new Set();

  while (cssQueue.size > 0) {
    const cssPath = [...cssQueue].find((p) => !processed.has(p));
    if (!cssPath) break;
    cssQueue.delete(cssPath);
    processed.add(cssPath);

    let css;
    try {
      css = await fs.readFile(cssPath, 'utf8');
    } catch {
      continue;
    }

    const urls = extractAssetUrls(css);
    for (const url of urls) {
      await registerAndDownload(url);
    }
  }
}

async function main() {
  console.log('Collecting asset URLs from crawled pages...\n');
  await ensureDir(ASSETS_DIR);

  const htmlFiles = await collectHtmlFiles(SOURCE_DIR);
  const allUrls = new Set();

  for (const file of htmlFiles) {
    const html = await fs.readFile(file, 'utf8');
    for (const url of extractAssetUrls(html)) allUrls.add(url);
    const cssLinks = html.match(/href=["'](https?:\/\/static\.tildacdn\.com\/[^"']+\.css[^"']*)["']/gi) ?? [];
    for (const link of cssLinks) {
      const m = link.match(/href=["']([^"']+)["']/i);
      if (m) allUrls.add(normalizeAssetUrl(m[1]));
    }
  }

  console.log(`Found ${allUrls.size} unique CDN URLs\nDownloading:`);
  for (const url of allUrls) {
    await registerAndDownload(url);
  }

  await downloadVendorFiles();
  await processCssAssets();

  await writeJson(MANIFEST_PATH, {
    generatedAt: new Date().toISOString(),
    cdnHosts: CDN_HOSTS,
    assets: manifest,
  });

  const ok = Object.values(manifest).filter((v) => v.local).length;
  const failed = Object.values(manifest).filter((v) => v.error).length;
  console.log(`\nDone: ${ok} assets saved, ${failed} failures`);
  console.log(`Manifest: ${path.relative(ROOT, MANIFEST_PATH)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
