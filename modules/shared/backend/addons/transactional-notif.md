---
id: backend/addons/transactional-notif
domain: backend
group: addons
title: Transactional Notifications (Email / SMS / Push)
description: Reliable transactional email, SMS, and push delivery with async decoupling, provider abstraction, template hygiene, and anti-abuse throttling
order: 61
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Backend Add-on: Transactional Notifications

Deliver critical transactional messages (verification links, OTPs, receipts, security alerts) reliably without blocking user requests:

1. **Async Decoupling & Provider Interface:**
   - Hide external providers (Resend, Postmark, SES, Twilio, FCM/APNs) behind a narrow `NotificationSender` interface so business services never depend on vendor SDK types.
   - Enqueue notification dispatches asynchronously (or via outbox/background queue) rather than blocking HTTP response latency on third-party SMTP/API round-trips.
   - Include a deterministic deduplication key (`notification_key`) so job retries never spam users with duplicate invoices or OTP messages.
2. **Security, Privacy & Deliverability Hygiene:**
   - **Never** log full OTP codes, magic-link tokens, password-reset URLs, or full email/SMS bodies containing PII in application logs.
   - Rate-limit notification-triggering endpoints (OTP resend, forgot-password, invite emails) per recipient and per IP to prevent SMS pumping and email bombing abuse.
   - Version HTML/text templates in source control, auto-escape all interpolated user strings, and require verified SPF/DKIM/DMARC sender domains in production.

<!-- checklist -->
- [ ] Notification providers are abstracted behind a narrow interface and dispatched asynchronously with deduplication keys
- [ ] OTPs, reset tokens, and sensitive message bodies are redacted from logs, and resend triggers enforce per-recipient and per-IP rate limits
- [ ] Templates auto-escape user-supplied values and production sending domains enforce SPF, DKIM, and DMARC
