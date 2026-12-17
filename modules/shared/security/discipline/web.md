---
id: security/discipline/web
domain: security
group: discipline
discipline_delta: web
title: Web Security Delta
description: Strictly Web-specific browser security controls (CSP, security headers, HttpOnly/SameSite cookies, CSRF/CORS origin checks, open-redirect defense, and XSS sink guards)
order: 15
disciplines:
  - web
min_level: L3
max_level: L4
---

## Web Browser Security Controls

Apply these Web-specific defenses across all HTML responses, browser cookies, CORS endpoints, and client-side rendering paths:

1. **Browser Security Headers & Content Security Policy (CSP):**
   - Emit explicit HTTP security headers on HTML and edge responses: `Content-Security-Policy` (nonce- or hash-based `script-src` without `unsafe-eval`, explicit `default-src 'self'`, and `frame-ancestors 'none'` or an allowlisted embed origin), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` disabling unused browser APIs, and `Strict-Transport-Security` (`max-age>=31536000; includeSubDomains`) on HTTPS origins.
   - Start new CSP rules in `Content-Security-Policy-Report-Only` briefly if needed during rollout, then enforce strict blocking mode before public launch.
2. **Cookie Flags & CSRF Defense:**
   - Set `HttpOnly`, `Secure`, and `SameSite=Lax` (or `SameSite=Strict` for sensitive admin panels) on all authentication and session cookies; prefer the `__Host-` cookie prefix when served over HTTPS on a single host.
   - Protect cookie-authenticated state-changing endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) against Cross-Site Request Forgery using strict `Origin`/`Referer` verification combined with a CSRF synchronizer or double-submit token, and forbid state mutations on `GET` requests.
3. **CORS Allowlists, Open-Redirect & DOM XSS Sinks:**
   - Configure CORS with an explicit origin allowlist matching deployed frontend domains. **Never** reflect arbitrary `Origin` headers or combine `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true`.
   - Validate all post-login or callback `redirect`/`next` query parameters so only relative internal paths (starting with `/` and not `//`) or explicitly allowlisted hosts are permitted.
   - Block raw HTML injection sinks (`innerHTML`, `dangerouslySetInnerHTML`, `javascript:` URLs in `href`/`src`) unless content passes a strict server- or client-side allowlist sanitizer (such as DOMPurify) matching `FRONTEND_GUIDE.md`.

<!-- level: L4 -->
## Enterprise Web Isolation Hardening (L4)

1. **Cross-Origin Isolation & Subresource Integrity:**
   - Enable `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin` (or `same-site` for shared asset domains) on sensitive web consoles, and enforce Subresource Integrity (`integrity` hashes) on any externally hosted third-party scripts or stylesheets.
<!-- /level -->

<!-- checklist -->
- [ ] Web responses enforce CSP (`frame-ancestors`, strict `script-src`), HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`
- [ ] Session cookies use `HttpOnly`, `Secure`, and `SameSite=Lax|Strict`, and cookie-authenticated mutations verify `Origin` plus CSRF tokens with zero mutations on `GET`
- [ ] CORS uses an explicit origin allowlist (never `*` with credentials), redirect parameters block open redirects, and DOM HTML/URL sinks reject unsanitized input or `javascript:` schemes
<!-- level: L4 -->
- [ ] High-sensitivity web surfaces apply `COOP`/`CORP` isolation headers and Subresource Integrity hashes for any third-party browser assets
<!-- /level -->
