---
id: bridges/web/baas-form-persistence
domain: bridge
group: web
title: BaaS Form & Lead Persistence (L1 Cherry-Pick)
description: Lightweight lead/contact form submission from an L1 static site to an insert-only BaaS table or serverless endpoint without full backend auth
order: 70
disciplines:
  - web
min_level: L2
max_level: L2
---

<!-- target: frontend -->
## Lightweight BaaS Form Persistence (L1 Cherry-Pick)

Allows an L1 static website to persist contact inquiries, waitlists, or leads reliably without introducing user login or a full custom backend server:

1. **Insert-Only Public Boundary & Zero Secret Keys:**
   - Submit form payloads to either a tiny serverless/edge form endpoint (which validates and writes using a server-only credential) or an **insert-only** BaaS table protected by a strict RLS policy that grants `INSERT` only and denies public `SELECT`, `UPDATE`, and `DELETE`.
   - **Never** embed `SERVICE_ROLE_KEY`, database connection strings, or private admin tokens in static client bundles.
2. **Client Validation, Spam Protection & Clear States:**
   - Validate required fields (name, email, message length bounds) before submitting, include lightweight anti-spam protection (honeypot field plus Turnstile/hCaptcha or edge rate limiting on the submission endpoint), and prevent double submissions while in flight.
   - Render explicit `submitting`, `success` (clear confirmation message), and `error` (friendly fallback with retry or alternate contact link) UI states.

<!-- checklist -->
- [ ] Form persistence uses an insert-only RLS policy or edge endpoint with zero private write secrets exposed in static client JS
- [ ] Form validates inputs, includes anti-spam/double-submit protection, and renders clear `submitting`, `success`, and `error` states
