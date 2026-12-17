---
id: observability/alerting/basic-webhook-alert
domain: observability
group: alerting
title: Basic Webhook Alerting
description: Actionable incident notifications routed to team chat webhooks (Slack, Discord, Telegram, or email) with deduplication, cooldown windows, and required incident metadata
order: 50
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - observability/alerting/tiered-severity-runbook
  - observability/alerting/slo-burn-rate-oncall
---

## Alerting & Escalation: Basic Webhook Alerting

Route critical operational alerts to the team's active chat or email channels while preventing alert fatigue:

1. **Actionable 5-Element Alert Payload:**
   - Every alert message must include five concise fields: `environment` (`prod`/`staging`), `severity` (`CRITICAL`/`WARNING`), `service_or_check`, `summary_with_metric_or_request_id`, and `immediate_next_step` (dashboard link or short action hint).
   - Separate production alerts into a dedicated channel distinct from staging/dev notifications so real outages are never buried under test noise.
2. **Deduplication & Noise Suppression:**
   - Configure alert grouping, hysteresis (`for: 3m-5m` sustained threshold where appropriate), and cooldown/repeat intervals so one outage sends a clear firing + resolved pair rather than flooding hundreds of duplicate messages.
   - Verify end-to-end alert delivery periodically with a scheduled test notification or dead-man's-switch heartbeat.

<!-- checklist -->
- [ ] Production alerts route to a dedicated webhook channel separate from staging and include environment, severity, target, correlation/metric detail, and next step
- [ ] Alerts enforce grouping, sustained-threshold windows, and resolved notifications to prevent chat alert fatigue
