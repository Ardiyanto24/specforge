---
id: database/addons/pgvector
domain: database
group: addons
title: pgvector (PostgreSQL Vector Search)
description: PostgreSQL pgvector embedding storage with explicit model/dimension versioning, HNSW/IVFFlat indexing, hybrid filtering, and tenant isolation
order: 134
disciplines:
  - shared
min_level: L3
max_level: L4
requires:
  - db:postgres
---

## Database Add-on: `pgvector` (Vector & Hybrid Search)

Store and query semantic embeddings directly inside PostgreSQL while controlling memory growth, index accuracy, and tenant safety:

1. **Pinned Embedding Dimensions & Model Versioning:**
   - Install `CREATE EXTENSION IF NOT EXISTS vector;` inside a versioned migration.
   - Always declare fixed vector dimensions (`vector(1536)` or `halfvec(...)`) alongside explicit `embedding_model` and `embedding_version` columns so switching embedding models later supports safe asynchronous re-embedding without corrupting cosine distances.
   - Keep raw chunk text and heavy embeddings in a dedicated child table (`document_chunks`) separated from hot transactional OLTP tables so `VACUUM` and primary-table cache residency stay healthy.
2. **ANN Indexing & Tenant-Safe Hybrid Filtering:**
   - Create an **HNSW** index (preferred for dynamic inserts and high recall, e.g. `USING hnsw (embedding vector_cosine_ops)`) or **IVFFlat** (only after sufficient data is loaded) matching the exact distance operator (`<=>` cosine, `<->` L2, `<#>` inner product) used in queries.
   - Always enforce `tenant_id` / ACL filters alongside similarity queries (leveraging `pgvector` 0.8+ iterative index scans `SET LOCAL hnsw.iterative_scan = strict_order;` or pre-filtered partitions) so strict tenant filters never return under-filled or cross-tenant results.
   - Generate embeddings asynchronously via background workers rather than inside synchronous user write transactions.

<!-- checklist -->
- [ ] Vector columns pin fixed dimensions, record `embedding_model`/`embedding_version`, and live in dedicated chunk tables separate from hot OLTP rows
- [ ] HNSW or IVFFlat index operator classes match query distance operators, and vector queries enforce strict server-side `tenant_id`/ACL filters
- [ ] Embedding generation and model re-indexing run asynchronously outside synchronous HTTP write transactions
