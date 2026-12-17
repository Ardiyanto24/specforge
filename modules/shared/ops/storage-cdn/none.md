---
id: ops/storage-cdn/none
domain: ops
group: storage-cdn
title: No Dedicated Object Storage / CDN
description: Lightweight setup without external S3-compatible object storage when user file uploads and large media distribution are out of scope
order: 60
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - ops/storage-cdn/s3-compatible-cdn
---

## Object Storage & CDN: None (Static Assets Only)

Keep infrastructure minimal when the application does not accept user-uploaded files or distribute heavy dynamic media:

1. **Zero Ephemeral Local Upload Anti-Pattern:**
   - Serve only build-time static assets bundled with the frontend deployment or platform CDN.
   - **Never** add ad-hoc user file uploads written to local container filesystems under this configuration; if user uploads or generated export files enter scope later, upgrade explicitly to `ops/storage-cdn/s3-compatible-cdn` (and `bridges/conventions/upload-presigned-url`).

<!-- checklist -->
- [ ] Application stores zero user-uploaded files on ephemeral local container disks
- [ ] Static bundled assets ship cleanly with the web deployment, and adding user uploads triggers adopting `s3-compatible-cdn`
