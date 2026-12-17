---
id: database/engine/mysql-mariadb
domain: database
group: engine
title: MySQL 8+ / MariaDB
description: Relational MySQL 8+ or MariaDB configured with utf8mb4, InnoDB, STRICT_TRANS_TABLES SQL mode, UTC session timezones, and explicit index hygiene
order: 25
disciplines:
  - shared
min_level: L2
max_level: L4
provides:
  - db:mysql
  - db:sql
conflicts:
  - database/engine/postgres-vps
  - database/engine/postgres-managed
  - database/engine/sqlite-local
  - database/engine/turso-libsql
  - database/engine/supabase
  - database/engine/mongodb
  - database/isolation/rls
  - database/addons/pgvector
  - backend/jobs/db-backed-queue
---

## Database Engine: MySQL 8+ / MariaDB

Configure **MySQL 8+** or **MariaDB 10.11+** strictly so legacy silent-truncation and charset pitfalls never corrupt production data:

1. **Strict Engine, Charset & SQL Mode Baseline:**
   - Standardize every database and table on **`InnoDB`** storage engine and **`utf8mb4`** charset with **`utf8mb4_0900_ai_ci`** (MySQL 8+) or **`utf8mb4_unicode_ci`** (MariaDB). Never use legacy 3-byte `utf8`/`utf8mb3` or non-transactional `MyISAM`.
   - Enforce strict SQL modes (`STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION`) so out-of-range numbers or invalid dates raise errors instead of silently coercing to zero.
   - Pin connection and server session timezone to **UTC** (`time_zone = '+00:00'`) and store timestamps in `DATETIME(6)` UTC (avoiding `TIMESTAMP` Y2038 limits) or `BIGINT` UTC milliseconds consistently.
2. **Primary Keys & DDL Caution:**
   - Store UUID v7 primary keys as `BINARY(16)` (ordered) or `CHAR(36)` consistently; remember InnoDB clusters rows by primary key, so avoid random UUID v4 primary keys that cause severe page splits and secondary-index bloat.
   - Remember MySQL DDL statements trigger an **implicit commit** (non-transactional DDL): design each migration step to be idempotent and small, and use `ALGORITHM=INPLACE, LOCK=NONE` (or online schema tools like `gh-ost` / `pt-online-schema-change`) on large production tables.

<!-- checklist -->
- [ ] All tables use `InnoDB`, `utf8mb4`, strict SQL mode, and UTC session timezone with non-Y2038-limited timestamp storage
- [ ] Primary keys avoid random UUID v4 clustering fragmentation, and large migrations account for MySQL's non-transactional DDL behavior
