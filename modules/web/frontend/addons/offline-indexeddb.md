---
id: frontend/addons/offline-indexeddb
domain: frontend
group: addons
title: Offline Resilience & IndexedDB
description: Client-side persistence with versioned IndexedDB schemas, idempotent sync queues, storage quota handling, and logout wipe
order: 103
disciplines:
  - web
min_level: L3
max_level: L4
---

## Frontend Add-On: Offline Resilience & IndexedDB

1. **Versioned Local Schema & Quota Safety:**
   - Use a typed IndexedDB wrapper (Dexie or `idb`) with explicit numeric schema versions and idempotent `onupgradeneeded` migrations.
   - Handle `QuotaExceededError` and browser private-mode storage restrictions gracefully with user-visible feedback instead of silent write drops.
2. **Explicit Sync Status & Idempotent Outbox Queue:**
   - Display clear online/offline and sync-queue status (`synced`, `pending`, `conflict`, `failed`) so users always know whether local edits have reached the server.
   - Attach a stable client-generated `Idempotency-Key` (UUID) to every queued offline mutation so network retries on reconnect never duplicate records.
3. **Strict Privacy Wipe on Logout:**
   - **Never** store raw auth secrets in IndexedDB, and wipe user-scoped IndexedDB tables completely upon logout or account/tenant switch so shared devices never leak cached private data.

<!-- checklist -->
- [ ] IndexedDB uses versioned migrations and handles quota/private-mode errors gracefully
- [ ] Queued offline mutations carry stable idempotency keys and expose clear sync/conflict UI states
- [ ] User-scoped local IndexedDB data is wiped cleanly on logout or account switch
