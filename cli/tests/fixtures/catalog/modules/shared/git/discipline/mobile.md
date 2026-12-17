---
id: git/discipline/mobile
domain: git
group: discipline
discipline_delta: mobile
title: Mobile Git Delta
description: Strictly non-redundant Git workflow rules specific to Mobile projects.
order: 5
disciplines: [mobile]
min_level: L1
---

## Mobile Signing & Store Metadata Hygiene

Never commit keystores or provisioning profiles to Git history.

<!-- checklist -->
- Confirm Android keystore and Apple signing certificates are gitignored
