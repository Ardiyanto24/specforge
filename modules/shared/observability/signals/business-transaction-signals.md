---
id: observability/signals/business-transaction-signals
domain: observability
group: signals
title: Business & Transaction Funnel Signals
description: Domain-level observability tracking checkout/payment completion, webhook settlement lag, signup conversion drops, and transactional notification delivery
order: 32
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Monitored Signals: Business & Transaction Health

Prevent silent business outages where HTTP status codes return `200 OK` while core revenue or user journeys are broken:

1. **Critical Conversion & Settlement Counters:**
   - Emit structured domain counters and latency gauges for key business transitions defined in `OBSERVABILITY_SPEC.md`: user signups completed, orders created, payments initiated vs settled, refunds processed, and subscription renewals.
   - Monitor the ratio of initiated payments to confirmed webhooks (`settlement_conversion_rate`) and time-to-settle lag so a broken payment gateway integration or expired provider key is caught within minutes.
2. **Outbound Notification & Integration Success:**
   - Track delivery success/failure rates for transactional emails, OTP SMS, and critical third-party API calls (e.g. shipping, KYC, tax APIs) alongside stuck-state detectors (e.g. orders stuck in `pending_payment` beyond the expiry window).

<!-- checklist -->
- [ ] Key domain transitions (signups, orders, payment initiation vs webhook settlement, notifications) emit structured counters and lag metrics
- [ ] Alerts detect silent business drops (settlement rate drop, stuck pending transactions, or transactional email/OTP delivery failures)
