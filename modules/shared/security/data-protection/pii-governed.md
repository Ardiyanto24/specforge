---
id: security/data-protection/pii-governed
domain: security
group: data-protection
title: PII-Governed Data Protection (UU PDP / GDPR)
description: Structured personal-data classification, lawful consent tracking, retention and erasure workflows, export portability, and automated PII redaction
order: 41
disciplines:
  - shared
min_level: L3
max_level: L4
conflicts:
  - security/data-protection/standard-hygiene
  - security/data-protection/encrypted-vault-compliance
---

## Data Protection: PII-Governed (UU PDP / GDPR)

Treat personal data (email, phone, full name, address, national ID, IP address, billing details) as a governed asset aligned with UU PDP / GDPR principles:

1. **PII Classification & Inventory:**
   - Classify every sensitive column and storage bucket in `SECURITY_SPEC.md` and `DATABASE_SPEC.md` (`Public`, `Internal`, `PII`, `Sensitive PII`), documenting purpose, lawful basis, and retention window.
   - Store explicit consent timestamps and policy version identifiers whenever processing relies on user consent (marketing emails, analytics cookies, third-party data sharing).
2. **Retention, Erasure & Portability Workflows:**
   - Implement deterministic right-to-erasure / account-deletion flows that purge or irreversibly anonymize personal identifiers (`user_deleted_<hash>@anonymized.invalid`) while preserving legally required financial ledger integrity via non-PII surrogate keys.
   - Provide a structured self-service or support-triggered user data export pipeline and automated scheduled pruning for expired logs, temporary files, and inactive PII records.
3. **Strict PII Scrubbing & Third-Party Boundary Control:**
   - Configure centralized log, trace, and error-tracker scrubbers so raw PII never leaves the application boundary into third-party telemetry tools or analytics payloads.
   - Verify every external sub-processor (email, SMS, analytics, AI APIs) receives only the minimum attributes required and is inventoried in `SECURITY_SPEC.md`.

<!-- checklist -->
- [ ] All PII columns and buckets are classified with retention windows and sub-processor inventories in `SECURITY_SPEC.md`
- [ ] Account deletion irreversibly purges or anonymizes PII without breaking financial ledger integrity, and consent versions/timestamps are recorded
- [ ] Logs, traces, error trackers, and analytics pipelines enforce automated PII redaction before emitting events
