---
id: ops/storage-cdn/s3-compatible-cdn
domain: ops
group: storage-cdn
title: S3-Compatible Object Storage & Edge CDN
description: Durable object storage (AWS S3, Cloudflare R2, MinIO, GCS) with strict public-vs-private bucket split, presigned URLs, lifecycle rules, and edge CDN delivery
order: 61
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - storage:s3-cdn
conflicts:
  - ops/storage-cdn/none
---

## Object Storage & CDN: S3-Compatible Storage + Edge CDN

Store user uploads, generated reports, and media assets outside application servers in durable S3-compatible object storage (Cloudflare R2, AWS S3, MinIO, or GCS) fronted by a CDN:

1. **Strict Public vs Private Bucket Separation:**
   - Separate **public media** (product images, avatars, marketing assets served read-only through a dedicated CDN domain like `cdn.example.com`) from **private documents** (invoices, KYC files, exports, DB backups stored in private buckets with public ACLs disabled and accessed strictly via short-lived presigned URLs after server authorization).
   - Configure explicit CORS rules scoped only to your frontend origins when using browser-direct presigned uploads (`bridges/conventions/upload-presigned-url`).
2. **Lifecycle Pruning, Encryption & Least-Privilege Keys:**
   - Enable server-side encryption at rest, object versioning (for critical or backup buckets), and automated lifecycle rules to abort incomplete multipart uploads (`<= 7 days`) and expire temporary export files automatically.
   - Issue separate least-privilege IAM/R2 credentials per bucket role (for example: app upload/read key vs backup append-only key that cannot delete historical snapshots).

<!-- checklist -->
- [ ] Public media and private user/backup objects live in separate buckets with public access disabled on private buckets and short-lived presigned URLs
- [ ] Bucket lifecycle policies abort stale multipart uploads and prune temporary files, with server-side encryption enabled
- [ ] Application and backup storage credentials follow least privilege scoped strictly to their required bucket and prefix
