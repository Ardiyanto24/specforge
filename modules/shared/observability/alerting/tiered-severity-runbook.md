---
id: observability/alerting/tiered-severity-runbook
domain: observability
group: alerting
title: Tiered Severity Alerting & Incident Runbooks
description: Structured Sev1-Sev3 severity routing separating urgent Critical pages from business-hours Warnings, with every Critical alert linked to an executable runbook
order: 51
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/alerting/basic-webhook-alert
  - observability/alerting/slo-burn-rate-oncall
---

## Alerting & Escalation: Tiered Severity & Runbooks

Ensure urgent production incidents receive rapid human response while non-urgent degradation stays calm and actionable:

1. **Explicit Severity Tiers & Escalation Routing:**
   - **Critical (`Sev1` / Page):** user-facing outage, `5xx` spike, payment webhook breakdown, WAL/backup failure, disk `>= 90%`, or active security attack. Route immediately to high-priority alerting (PagerDuty/Opsgenie/Better Stack phone/SMS/push + incident channel) with escalation if unacknowledged.
   - **Warning (`Sev2` / Chat):** elevated latency, DB pool `>= 75%`, disk `>= 80%`, queue lag trending up, or TLS expiring in `<= 14 days`. Route to team chat for business-hours triage without waking engineers at night.
   - **Info / Ticket (`Sev3`):** low-urgency anomalies or capacity reminders tracked in issue queues.
2. **Mandatory Runbook Link per Critical Alert:**
   - Every `Critical` alert rule defined in `OBSERVABILITY_SPEC.md` must link directly to a concise runbook (`docs/runbooks/<alert-slug>.md` or linked wiki) containing: (a) how to verify blast radius, (b) top 3 diagnostic queries/commands, and (c) safe mitigation or rollback steps.
   - Review alert noise monthly and delete, tune, or fix any alert that fires repeatedly without requiring human action.

<!-- checklist -->
- [ ] Alerts follow strict Critical (immediate escalation) vs Warning (business-hours chat) routing aligned with `OBSERVABILITY_SPEC.md`
- [ ] Every Critical alert links directly to a concise diagnostic and mitigation runbook, and noisy alerts are pruned or tuned regularly
