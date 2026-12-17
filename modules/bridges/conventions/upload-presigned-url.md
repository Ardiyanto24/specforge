---
id: bridges/conventions/upload-presigned-url
domain: bridge
group: conventions
title: File Upload - Presigned URL (Direct to Object Storage)
description: Three-step direct-to-storage upload (request signed slot -> PUT to S3/R2 -> backend confirm) keeping binary traffic off app servers
order: 65
disciplines:
  - shared
min_level: L2
max_level: L4
conflicts:
  - bridges/conventions/upload-direct-multipart
---

<!-- target: frontend -->
## File Upload Contract: Presigned URL (Frontend)

1. **Three-Step Direct Upload Flow:**
   - Never stream large binary files through backend API or BFF memory. Follow the strict 3-step contract:
     1. Validate file MIME type and max byte size client-side, then request a short-lived presigned upload URL + `upload_id` from the backend.
     2. Upload the binary payload directly to Object Storage (`PUT` with exact signed `Content-Type` and `Content-Length`) showing clear progress and cancel/retry controls.
     3. Call the backend confirmation endpoint with `upload_id` before attaching the asset to any domain entity.

<!-- checklist -->
- [ ] File uploads validate type/size client-side and upload directly to Object Storage via short-lived presigned URLs
- [ ] Frontend calls the backend confirmation endpoint and surfaces progress, cancel, and failure retry states cleanly

<!-- target: backend -->
## File Upload Contract: Presigned URL (Backend)

1. **Short-Lived Signed Slots & Post-Upload Verification:**
   - Issue presigned `PUT` URLs with short expiry (2-5 minutes), strict `Content-Type` and exact `Content-Length` bounds, and server-generated opaque object keys (UUID-based; **never** derive storage paths from raw user filenames to prevent path traversal).
   - In the confirmation endpoint, verify the object exists in storage, matches expected byte size and magic bytes/MIME allowlist, and only then transition the file record from `pending` to `active`.
   - Never serve untrusted user-uploaded HTML/SVG inline on the primary application domain.

<!-- checklist -->
- [ ] Presigned URLs enforce short expiry, exact MIME/size constraints, and server-generated UUID object keys (never raw user filenames)
- [ ] Confirmation endpoint verifies object presence, size, and magic bytes before activating the record

<!-- target: ops -->
## Presigned Upload Bucket & Lifecycle Rules (Ops)

1. **Scoped CORS, Lifecycle Cleanup & Separate Asset Origin:**
   - Configure bucket CORS strictly for the application origin (`PUT`/`GET` only) and add a lifecycle rule to expire unconfirmed/orphaned `pending` uploads (e.g. after 24 hours).
   - Serve user-uploaded files from a separate CDN/storage domain (or `Content-Disposition: attachment`) to isolate cookies from untrusted file origins.

<!-- checklist -->
- [ ] Object storage bucket restricts CORS to trusted app origins and expires orphaned unconfirmed uploads automatically
- [ ] User-uploaded assets are served from an isolated CDN/storage origin or with safe `Content-Disposition` headers
