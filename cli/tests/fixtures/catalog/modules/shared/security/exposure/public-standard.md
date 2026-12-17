---
id: security/exposure/public-standard
domain: security
group: exposure
title: Public Internet Exposure
description: Security posture for public-facing web traffic.
order: 10
disciplines: [shared]
min_level: L3
auto_include: [security/abuse-defense/rate-limit-standard]
---

## Public Exposure Posture

Treat all client inputs and headers as untrusted.

<!-- checklist -->
- Confirm public endpoints enforce strict input size limits
