---
id: observability/alerting/slo-burn-rate-oncall
domain: observability
group: alerting
title: Multi-Window SLO Burn-Rate Alerting & On-Call Rotation
description: Symptom-based multi-window error-budget burn-rate alerting paired with formal primary/secondary on-call rotation, incident commander roles, and blameless postmortems
order: 52
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - observability/alerting/basic-webhook-alert
  - observability/alerting/tiered-severity-runbook
---

## Alerting & Escalation: SLO Burn-Rate & On-Call Governance

Alert primarily on user-visible **Service Level Objectives (SLOs)** and error-budget consumption rather than noisy low-level host symptoms:

1. **Multi-Window Error-Budget Burn-Rate Alerts:**
   - Define explicit SLIs (availability and latency targets per critical user journey) and error budgets in `OBSERVABILITY_SPEC.md`.
   - Use multi-window, multi-burn-rate alerting rules:
     - **Fast Burn (Page immediately):** e.g. `> 14.4x` burn rate over both `1h` and `5m` windows (2% of monthly budget consumed in 1 hour).
     - **Slow Burn (Urgent ticket / business-hours escalation):** e.g. `> 3x` burn rate over both `6h` and `30m` windows.
   - Retain hard-limit infrastructure pages strictly for imminent catastrophic cliffs (backup/WAL archiving failure, disk `>= 90%`, certificate expiry `<= 7d`, tamper-evident audit chain break).
2. **Formal On-Call Rotation & Blameless Postmortems:**
   - Maintain a primary and secondary on-call schedule with explicit acknowledgment timeouts (e.g. `10-15 min` auto-escalation), designated Incident Commander protocol for `Sev1` incidents, and customer status-page update cadence.
   - Require a written blameless postmortem within 48 hours of every `Sev1` incident recording timeline, root cause, error-budget impact, and tracked preventive action items.

<!-- checklist -->
- [ ] Critical user journeys define SLIs/SLOs in `OBSERVABILITY_SPEC.md` with multi-window fast-burn (page) and slow-burn (ticket) error-budget alerts
- [ ] Formal primary/secondary on-call rotation, auto-escalation timeouts, runbooks, and `Sev1` blameless postmortem workflows are enforced
- [ ] Catastrophic safety-net alerts (WAL/backup failure, disk exhaustion, audit-chain mismatch) remain active alongside SLO burn-rate rules
