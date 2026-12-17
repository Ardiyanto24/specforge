---
id: backend/addons/async-export-pdf
domain: backend
group: addons
title: Asynchronous Exports & PDF/Report Generation
description: Non-blocking CSV, Excel, and PDF export pipeline with streaming queries, object storage delivery, short-lived download URLs, and formula-injection defense
order: 64
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Backend Add-on: Asynchronous Exports & PDF/Report Generation

Keep large data exports (CSV, XLSX) and headless-browser/template PDF generation from starving web API servers:

1. **Async Job Lifecycle & Memory-Bounded Streaming:**
   - Offload report and PDF generation to an asynchronous job endpoint (`POST /exports` -> `202 Accepted` with `export_id`, poll `GET /exports/{id}` or push via SSE/email notification).
   - Stream database rows in batches (keyset cursor or server-side cursor) directly into the file writer rather than loading tens of thousands of rows into memory at once.
   - Run heavy PDF renderers (Chromium/Playwright, Typst, WeasyPrint) with strict memory/CPU cgroup limits and per-job timeouts so a malformed template cannot OOM-kill API workers.
2. **Secure Delivery & Cleanup:**
   - Upload generated artifacts to private object storage and serve them via short-lived signed download URLs (e.g. 5-15 minutes) verified against the requesting user's ownership and tenant scope. Never store exports in publicly guessable web directories.
   - Apply automatic lifecycle expiration rules (e.g. 24-72 hours) so exported PII artifacts do not accumulate indefinitely.
3. **CSV Formula & HTML Injection Prevention:**
   - Neutralize spreadsheet formula injection in CSV/XLSX cells starting with `=`, `+`, `-`, `@`, tab, or carriage return.
   - Sanitize all untrusted user input rendered into HTML-to-PDF templates and block arbitrary external network fetches inside headless PDF renderers (preventing local-file and SSRF leaks).

<!-- checklist -->
- [ ] Large exports and PDF generation execute asynchronously with batched streaming, memory limits, and per-job timeouts
- [ ] Generated export files live in private object storage with short-lived ownership-checked signed URLs and automatic lifecycle expiration
- [ ] CSV/XLSX exporters neutralize formula injection (`=`, `+`, `-`, `@`) and HTML-to-PDF renderers sanitize input and block internal network SSRF
