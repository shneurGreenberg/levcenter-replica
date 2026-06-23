import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(__dirname, '..');
export const SOURCE_DIR = path.join(ROOT, 'source', 'pages');
export const PUBLIC_DIR = path.join(ROOT, 'public');
export const ASSETS_DIR = path.join(PUBLIC_DIR, 'assets');
export const VENDOR_DIR = path.join(PUBLIC_DIR, 'vendor', 'tilda');
export const MANIFEST_PATH = path.join(ROOT, 'source', 'asset-manifest.json');

export const BASE_URL = 'https://levcenter.ru';

export const RU_ROUTES = [
  '/',
  '/o-nas',
  '/programmi',
  '/docs',
  '/komanda',
  '/roditelyam',
  '/uchebny-centr',
  '/kak-poluchit-pomosch',
  '/kak-nam-pomoch',
  '/smi-o-nas',
  '/contakty',
  '/support',
];

export const EN_ROUTES = [
  '/en',
  '/about-en',
  '/school-en',
  '/aid-en',
  '/contacts-en',
  '/education-en',
  '/gallery-photo-en',
  '/gallery-pool-en',
  '/gallery-video-en',
  '/media-en',
  '/news-en',
  '/onetime-en',
  '/pertners-en',
  '/pool-en',
  '/recurrent-en',
  '/reviews-en',
];

export const ROUTES = [...RU_ROUTES, ...EN_ROUTES];

export const CDN_HOSTS = [
  'static.tildacdn.com',
  'thb.tildacdn.com',
  'ws.tildacdn.com',
  'neo.tildacdn.com',
];

export const TILDA_VENDOR_FILES = [
  'css/tilda-grid-3.0.min.css',
  'css/tilda-animation-2.0.min.css',
  'css/tilda-cards-1.0.min.css',
  'css/tilda-cover-1.0.min.css',
  'css/tilda-forms-1.0.min.css',
  'css/tilda-menusub-1.0.min.css',
  'css/tilda-menu-widgeticons-1.0.min.css',
  'css/tilda-popup-1.1.min.css',
  'css/tilda-slds-1.4.min.css',
  'js/jquery-1.10.2.min.js',
  'js/hammer.min.js',
  'js/tilda-polyfill-1.0.min.js',
  'js/tilda-scripts-3.0.min.js',
  'js/tilda-lazyload-1.0.min.js',
  'js/tilda-animation-2.0.min.js',
  'js/tilda-animation-sbs-1.0.min.js',
  'js/tilda-cards-1.0.min.js',
  'js/tilda-cover-1.0.min.js',
  'js/tilda-events-1.0.min.js',
  'js/tilda-forms-1.0.min.js',
  'js/tilda-menu-1.0.min.js',
  'js/tilda-menusub-1.0.min.js',
  'js/tilda-menu-widgeticons-1.0.min.js',
  'js/tilda-popup-1.0.min.js',
  'js/tilda-slds-1.4.min.js',
  'js/tilda-skiplink-1.0.min.js',
  'js/tilda-text-clamp.min.js',
  'js/tilda-video-1.0.min.js',
  'js/tilda-zero-1.1.min.js',
  'js/tilda-zero-scale-1.0.min.js',
];

export function routeToSourcePath(route) {
  if (route === '/') return path.join(SOURCE_DIR, 'index.html');
  return path.join(SOURCE_DIR, route.replace(/^\//, ''), 'index.html');
}

export function routeToPublicPath(route) {
  if (route === '/') return path.join(PUBLIC_DIR, 'index.html');
  return path.join(PUBLIC_DIR, route.replace(/^\//, ''), 'index.html');
}
