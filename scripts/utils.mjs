import fs from 'node:fs/promises';
import path from 'node:path';

export async function ensureDir(dirPath) {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function writeFileEnsured(filePath, content) {
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, content);
}

export async function readJson(filePath, fallback = {}) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

export async function writeJson(filePath, data) {
  await writeFileEnsured(filePath, JSON.stringify(data, null, 2));
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function normalizeHtml(html) {
  return html.replace(/\r\n/g, '\n');
}

export function decodeHtmlEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

export async function fetchWithRetry(url, retries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: '*/*',
        },
        redirect: 'follow',
      });
      if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
      return response;
    } catch (error) {
      lastError = error;
      await sleep(attempt * 500);
    }
  }
  throw lastError;
}

export function normalizeAssetUrl(rawUrl) {
  let url = decodeHtmlEntities(rawUrl.trim()).replace(/^['"]|['"]$/g, '');
  if (url.startsWith('//')) url = `https:${url}`;
  const q = url.indexOf('?');
  if (q !== -1) url = url.slice(0, q);
  return url;
}

export function isTildaCdnUrl(url) {
  try {
    return ['static.tildacdn.com', 'thb.tildacdn.com', 'ws.tildacdn.com', 'neo.tildacdn.com'].includes(
      new URL(url).hostname,
    );
  } catch {
    return false;
  }
}

/** Map remote CDN URL to relative path under public/assets. */
export function urlToLocalAssetPath(urlString) {
  const url = new URL(normalizeAssetUrl(urlString));
  const pathname = decodeURIComponent(url.pathname.replace(/^\/+/, ''));

  if (url.hostname === 'ws.tildacdn.com') {
    return path.posix.join('ws.tildacdn.com', pathname);
  }
  if (url.hostname === 'thb.tildacdn.com') {
    const parts = pathname.split('/').filter(Boolean);
    const file = parts.at(-1) || 'asset.bin';
    const folder = parts[0] || 'misc';
    return path.posix.join('thb.tildacdn.com', folder, file);
  }
  return path.posix.join(url.hostname, pathname);
}

export function localAssetToWebPath(localRel) {
  return `/assets/${localRel.replace(/\\/g, '/')}`;
}

export function vendorFileToWebPath(vendorFile) {
  return `/vendor/tilda/${path.basename(vendorFile)}`;
}

export function extractAssetUrls(text) {
  const urls = new Set();
  const re =
    /https?:\/\/(?:static|thb|ws|neo)\.tildacdn\.com\/[A-Za-z0-9_\-./%]+(?:\.(?:css|js|woff2?|png|jpe?g|gif|svg|webp|ico|mp4|pdf))?/gi;
  let match;
  while ((match = re.exec(text)) !== null) {
    const cleaned = normalizeAssetUrl(match[0]);
    if (cleaned.startsWith('http')) urls.add(cleaned);
  }
  return [...urls];
}

export function applyBasePath(content, basePath) {
  if (!basePath || basePath === '/') return content;
  const base = basePath.replace(/\/$/, '');
  let out = content;
  out = out.replace(/((?:href|src|content|data-original)=["'])\/(?!\/)/g, `$1${base}/`);
  out = out.replace(/url\(\s*(['"]?)\/(?!\/)/g, `url($1${base}/`);
  return out;
}

export function rewriteInternalLinks(html) {
  let out = html;
  out = out.replace(/https?:\/\/(?:www\.)?levcenter\.ru(\/[^"'\\)\s#]*)/gi, (_, p) => p || '/');
  out = out.replace(/href="\/\/levcenter\.ru(\/[^"]*)"/gi, 'href="$1"');
  out = out.replace(/content="https?:\/\/(?:www\.)?levcenter\.ru([^"]*)"/gi, 'content="$1"');
  out = out.replace(/<link rel="dns-prefetch" href="https?:\/\/(?:static|ws|thb|neo)\.tildacdn\.com"[^>]*>\s*/gi, '');
  out = out.replace(/<link rel="preconnect" href="https?:\/\/(?:static|ws|thb|neo)\.tildacdn\.com"[^>]*>\s*/gi, '');
  out = out.replace(/href="http:\/\/levcenter\.ru"/gi, 'href="/"');
  out = out.replace(/content="http:\/\/levcenter\.ru"/gi, 'content="/"');
  return out;
}

export async function collectHtmlFiles(dir) {
  const files = [];
  async function walk(current) {
    let entries = [];
    try {
      entries = await fs.readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(full);
      else if (entry.name.endsWith('.html')) files.push(full);
    }
  }
  await walk(dir);
  return files;
}
