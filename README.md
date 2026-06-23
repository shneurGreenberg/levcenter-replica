# Levcenter.ru — Bilingual Static Replica

Self-hosted mirror of [levcenter.ru](https://levcenter.ru/) with all **28 pages** (12 Russian + 16 English), localized Tilda assets, and preserved interactive behavior (carousels, mobile menu, forms, cookie banner).

## Quick start

```bash
# Re-crawl live site, download assets, rewrite URLs, validate
npm run build

# Preview locally
npm run serve
# Open http://localhost:3000
```

## Project structure

```
levcenter-replica/
  scripts/
    crawl-pages.mjs      # Fetch all 28 routes from levcenter.ru
    download-assets.mjs  # Download CDN assets + Tilda vendor bundles
    rewrite-urls.mjs     # Rewrite URLs → public/ with local paths
    validate-links.mjs   # Verify pages, assets, no remote CDN refs
    build.mjs            # Run full pipeline
  source/
    pages/               # Raw crawled HTML (gitignored)
    asset-manifest.json  # Remote → local path map (gitignored)
  public/                # Deployable static site
    index.html           # Russian homepage
    o-nas/index.html     # … all RU routes
    en/index.html        # English homepage
    about-en/index.html  # … all EN routes
    assets/              # Images, fonts, page CSS (~570 files)
    vendor/tilda/        # jQuery + Tilda JS/CSS bundles
    vercel.json
    _redirects
```

## Mirrored routes

### Russian (12)
`/`, `/o-nas`, `/programmi`, `/docs`, `/komanda`, `/roditelyam`, `/uchebny-centr`, `/kak-poluchit-pomosch`, `/kak-nam-pomoch`, `/smi-o-nas`, `/contakty`, `/support`

### English (16)
`/en`, `/about-en`, `/school-en`, `/aid-en`, `/contacts-en`, `/education-en`, `/gallery-photo-en`, `/gallery-pool-en`, `/gallery-video-en`, `/media-en`, `/news-en`, `/onetime-en`, `/pertners-en`, `/pool-en`, `/recurrent-en`, `/reviews-en`

## Deployment

The `public/` folder is the complete static site. Deploy it to any static host.

### Vercel
```bash
cd levcenter-replica
npx vercel --prod public
```
`public/vercel.json` sets long-cache headers for `/assets/` and `/vendor/`.

### Netlify
```bash
netlify deploy --prod --dir=public
```
`public/_redirects` maps clean URLs to `*/index.html`.

### Any VPS / nginx
Point the web root at `public/` and enable `try_files $uri $uri/ $uri/index.html =404;`.

## Forms & donations

Contact forms retain Tilda markup and `data-tilda-formskey`, so submissions go to Tilda’s form API (same as the live site).

**Important:** If you deploy to a **new domain**, Tilda may require domain allowlisting in the Tilda project admin for forms and payment widgets to work. Options:
1. Deploy on `levcenter.ru` (replace Tilda hosting)
2. Whitelist the new domain in Tilda admin
3. Proxy form POSTs server-side (not included in this static build)

Donation pages (`/support`, `/onetime-en`, `/recurrent-en`) mirror payment embeds from the live site.

## Updating the mirror

When the live site changes:
```bash
npm run build
```
This re-crawls all pages, downloads new/changed assets, and regenerates `public/`.

Individual steps:
```bash
npm run crawl     # Fetch HTML only
npm run assets    # Download assets only
npm run rewrite   # Regenerate public/ from source
npm run validate  # Check for broken links/assets
```

## Design tokens preserved

| Token | Value |
|-------|-------|
| Cream background | `#fbf7ef` |
| Primary orange | `#ff8103` |
| Green CTA | `#6bc738` |
| Navy text | `#1c2169`, `#41468b` |
| Mobile menu blue | `#5b9cdd` |
| Font | BrisaSans (self-hosted in page CSS) |

## Requirements

- Node.js 18+
- Network access to `levcenter.ru` and `tildacdn.com` (for initial crawl/download only; the deployed site is self-contained)
