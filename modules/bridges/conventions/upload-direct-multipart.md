---
id: bridges/conventions/upload-direct-multipart
domain: bridge
group: conventions
title: File Upload - Direct Multipart (Server-Validated)
description: Small-file multipart/form-data uploads streamed directly to the backend when immediate server-side inspection or synchronous parsing is required
order: 66
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/conventions/upload-presigned-url
---

<!-- target: frontend -->
## File Upload Contract: Direct Multipart (Frontend)

1. **Strict Size Check & Standard `FormData` Submission:**
   - Validate allowed extensions, MIME types, and strict small-file byte limits before sending `FormData` to avoid wasting bandwidth on guaranteed `413 Payload Too Large` rejections.
   - Never manually set the `Content-Type: multipart/form-data` header when sending `FormData` via `fetch` (let the browser generate the boundary parameter automatically), and disable duplicate submit clicks while uploading.

<!-- checklist -->
- [ ] Client validates allowed file types and size caps before submitting `FormData` without overriding the browser multipart boundary
- [ ] Upload UI prevents double submission and handles `413` / `415` / `422` errors with clear user guidance

<!-- target: backend -->
## File Upload Contract: Direct Multipart (Backend)

1. **Bounded Streaming & Zero Memory Buffering Abuse:**
   - Enforce a strict hard maximum request body size (`MaxBytesReader` / framework multipart cap, e.g. 5-10 MB) and stream incoming parts directly to temporary storage or object storage rather than buffering unbounded uploads in RAM.
   - Inspect **magic bytes** (file header signature) rather than trusting client-supplied `Content-Type` or file extension, reject disallowed types with `415 Unsupported Media Type`, and generate fresh UUID filenames (never reuse raw user paths).

<!-- checklist -->
- [ ] Multipart handlers enforce strict hard byte limits and stream parts without unbounded RAM buffering
- [ ] Backend validates file magic bytes against an explicit allowlist and stores files under generated UUID names

<!-- target: security -->
## Direct Multipart Upload Hardening (Security)

1. **Anti-DoS, Decompression Bombs & Execution Isolation:**
   - Guard against zip/image decompression bombs (cap pixel dimensions and extracted size before re-encoding images/PDFs) and strip EXIF GPS metadata from user-uploaded photos where privacy matters.
   - Store uploaded files outside executable/static code roots and serve downloads with `X-Content-Type-Options: nosniff` and `Content-Disposition: attachment` for non-image files.

<!-- checklist -->
- [ ] Image/archive processing enforces dimension and decompression caps and strips sensitive EXIF metadata where needed
- [ ] Uploaded files are isolated from executable roots and served with `X-Content-Type-Options: nosniff`
