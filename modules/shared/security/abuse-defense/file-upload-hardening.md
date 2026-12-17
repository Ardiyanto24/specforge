---
id: security/abuse-defense/file-upload-hardening
domain: security
group: abuse-defense
title: File Upload Security Hardening
description: Strict extension and magic-byte MIME validation, size quotas, isolated non-executable object storage serving, malware scanning hooks, and safe download headers
order: 53
disciplines:
  - shared
min_level: L3
max_level: L4
---

## Abuse Defense: File Upload Hardening

Prevent stored XSS, server-side path traversal, zip bombs, and malware hosting across all user-uploaded documents and media:

1. **Strict Type, Magic-Byte & Size Validation:**
   - Enforce an explicit allowlist of permitted file types and maximum byte sizes per upload purpose (avatar, invoice PDF, attachment) documented in `SECURITY_SPEC.md`.
   - Never trust client-supplied `Content-Type` headers or filename extensions alone: inspect actual file **magic bytes** (file signature) on upload or post-upload processing, and strip/re-encode user-uploaded images (removing EXIF GPS metadata and neutralizing polyglot payloads).
   - Reject active/executable formats (`.svg` unless sanitized and served from an isolated non-cookie domain, `.html`, `.js`, `.exe`, `.sh`, macro-enabled office files) on general user upload flows.
2. **Safe Storage Keys & Isolated Serving:**
   - Generate server-controlled random object keys (`uploads/{tenant_id}/{uuid}.{ext}`), never interpolating raw user filenames into filesystem paths or S3 keys (anti-path-traversal).
   - Serve untrusted user files from a separate sandbox domain/CDN (distinct from the app's session-cookie domain) with `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`, and `Content-Security-Policy: sandbox`.
3. **Quarantine & Malware Scanning:**
   - For high-risk document uploads shared across users or internal staff, land uploads in a quarantine bucket/prefix and promote to active storage only after asynchronous antivirus/CDR scanning succeeds.

<!-- checklist -->
- [ ] Uploads enforce explicit per-use-case size limits, extension allowlists, server-side magic-byte validation, and EXIF stripping/re-encoding for images
- [ ] Stored object keys use server-generated random IDs (never raw user filenames) and user files are served with `X-Content-Type-Options: nosniff` and safe `Content-Disposition` from an isolated domain
- [ ] Private user files require server-side authorization checks and short-lived signed download URLs rather than guessable public paths
