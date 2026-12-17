---
id: frontend/addons/seo-public-discovery
domain: frontend
group: addons
title: SEO & Public Discovery
description: Complete crawlable metadata, canonical URLs, OpenGraph/Twitter cards, robots/sitemap discipline, and structured JSON-LD data
order: 104
disciplines:
  - web
min_level: L1
max_level: L4
---

## Frontend Add-On: SEO & Public Discovery

1. **Unique Per-Page Metadata & Canonical URLs:**
   - Every indexable public route must render a unique `<title>`, concise `<meta name="description">`, and absolute `<link rel="canonical" href="...">` built from the configured canonical site origin (never `localhost` or preview hostnames).
   - Provide OpenGraph (`og:title`, `og:description`, `og:image`, `og:type`, `og:url`) and Twitter card tags using verified absolute image URLs.
2. **Crawl Control (`robots.txt`, `sitemap.xml`, `noindex`):**
   - Generate an up-to-date `sitemap.xml` listing only canonical public routes and publish `robots.txt` pointing to the sitemap while blocking private/authenticated prefixes (`/app`, `/admin`, `/api`).
   - Emit `<meta name="robots" content="noindex, nofollow">` (or `X-Robots-Tag: noindex`) on staging/preview deployments and private utility views.
3. **Honest Structured Data & Core Web Vitals Hygiene:**
   - Emit valid Schema.org JSON-LD (`Organization`, `Article`, `Product`, `BreadcrumbList`) backed strictly by real rendered page data (never fabricate ratings, reviews, or fake stats).
   - Keep the primary above-the-fold hero image as an eager HTML `<img>` (`fetchpriority="high"`, never `loading="lazy"`) with explicit `width`/`height`.

<!-- checklist -->
- [ ] Every public page emits unique `<title>`, `<meta name="description">`, absolute canonical URL, and OpenGraph tags
- [ ] `robots.txt` and `sitemap.xml` are generated accurately while staging/preview and private routes emit `noindex`
- [ ] JSON-LD structured data reflects real page content only and above-the-fold hero images are eager with `fetchpriority="high"`
