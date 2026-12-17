import { DEFAULT_LANG, pickText, type Lang, type LocalizedText } from "./i18n.js";
import {
  DOMAIN_GUIDE_FILES,
  DOMAIN_SPEC_FILES,
  isSpecDomain,
  type Domain,
  type ModuleDomain,
} from "./schema.js";

export const DOMAIN_SECTION_ORDER: readonly ModuleDomain[] = [
  "frontend",
  "backend",
  "bridge",
  "database",
  "security",
  "observability",
  "git",
  "ops",
];

export interface DomainDisplayMeta {
  id: ModuleDomain;
  label: LocalizedText;
  hint: LocalizedText;
  description: LocalizedText;
  guideFile: string | null;
  specFile: string | null;
}

export const DOMAIN_META: Readonly<Record<ModuleDomain, DomainDisplayMeta>> = {
  frontend: {
    id: "frontend",
    label: { en: "Frontend", id: "Frontend" },
    hint: { en: DOMAIN_GUIDE_FILES.frontend, id: DOMAIN_GUIDE_FILES.frontend },
    description: {
      en: "UI framework, rendering and caching strategy, app topology, styling, components, state, testing, deploy, and frontend add-ons.",
      id: "Framework UI, strategi rendering & caching, topologi aplikasi, styling, komponen, state, testing, deploy, dan add-ons frontend.",
    },
    guideFile: DOMAIN_GUIDE_FILES.frontend,
    specFile: DOMAIN_SPEC_FILES.frontend,
  },
  backend: {
    id: "backend",
    label: { en: "Backend", id: "Backend" },
    hint: { en: DOMAIN_GUIDE_FILES.backend, id: DOMAIN_GUIDE_FILES.backend },
    description: {
      en: "Language/framework, backend topology, internal code pattern, background jobs/queues, external integrations, and backend testing.",
      id: "Bahasa/framework, topologi backend, pola kode internal, background jobs/queue, integrasi eksternal, dan testing backend.",
    },
    guideFile: DOMAIN_GUIDE_FILES.backend,
    specFile: DOMAIN_SPEC_FILES.backend,
  },
  bridge: {
    id: "bridge",
    label: { en: "Cross-Domain Bridges", id: "Bridges Lintas-Domain" },
    hint: {
      en: "FE <-> BE, Security <-> Observability, DB <-> Ops contracts",
      id: "Kontrak FE <-> BE, Security <-> Observability, DB <-> Ops",
    },
    description: {
      en: "Shared cross-domain contracts: network access path, API protocol, realtime, auth transport, JSON/versioning/idempotency/upload conventions.",
      id: "Kontrak lintas-domain: jalur akses jaringan, protokol API, realtime, transport autentikasi, konvensi JSON/versioning/idempotency/upload.",
    },
    guideFile: null,
    specFile: null,
  },
  database: {
    id: "database",
    label: { en: "Database", id: "Database" },
    hint: { en: DOMAIN_GUIDE_FILES.database, id: DOMAIN_GUIDE_FILES.database },
    description: {
      en: "Database engine, data access layer, migration tool, role isolation, schema, tenancy, caching, replication topology, and backup/DR.",
      id: "Engine database, lapisan akses data, tool migrasi, isolasi role, skema, tenancy, caching, topologi replikasi, dan backup/DR.",
    },
    guideFile: DOMAIN_GUIDE_FILES.database,
    specFile: DOMAIN_SPEC_FILES.database,
  },
  security: {
    id: "security",
    label: { en: "Security", id: "Keamanan (Security)" },
    hint: { en: DOMAIN_GUIDE_FILES.security, id: DOMAIN_GUIDE_FILES.security },
    description: {
      en: "Exposure profile, authorization (RBAC/ABAC), PII/cryptography protection, anti-abuse defense, DevSecOps gates, and security audit trail.",
      id: "Profil paparan user, otorisasi (RBAC/ABAC), proteksi PII/kriptografi, pertahanan anti-abuse, DevSecOps gate, dan audit trail keamanan.",
    },
    guideFile: DOMAIN_GUIDE_FILES.security,
    specFile: DOMAIN_SPEC_FILES.security,
  },
  observability: {
    id: "observability",
    label: { en: "Observability", id: "Observability & Monitoring" },
    hint: { en: DOMAIN_GUIDE_FILES.observability, id: DOMAIN_GUIDE_FILES.observability },
    description: {
      en: "Telemetry stack, application/security/business/RUM signals, uptime probes, alerting escalation, and log retention.",
      id: "Stack telemetry, sinyal aplikasi/keamanan/bisnis/RUM, uptime probe, eskalasi alerting, dan retensi log.",
    },
    guideFile: DOMAIN_GUIDE_FILES.observability,
    specFile: DOMAIN_SPEC_FILES.observability,
  },
  git: {
    id: "git",
    label: { en: "Git & CI/CD", id: "Git & CI/CD" },
    hint: { en: DOMAIN_GUIDE_FILES.git, id: DOMAIN_GUIDE_FILES.git },
    description: {
      en: "Branching strategy, team workflow/CODEOWNERS, versioning tags, and release flow (pure execution guide, no SPEC file).",
      id: "Strategi branching, alur tim/CODEOWNERS, versioning tag, dan alur rilis (murni panduan eksekusi tanpa file SPEC).",
    },
    guideFile: DOMAIN_GUIDE_FILES.git,
    specFile: null,
  },
  ops: {
    id: "ops",
    label: { en: "Infrastructure & Ops", id: "Infrastruktur & Ops" },
    hint: { en: DOMAIN_GUIDE_FILES.ops, id: DOMAIN_GUIDE_FILES.ops },
    description: {
      en: "Infrastructure topology and scaling, reverse proxy/LB, secrets management, deploy/rollback strategy, and object storage/CDN.",
      id: "Topologi infrastruktur & scaling, reverse proxy/LB, manajemen secret, strategi deploy/rollback, dan object storage/CDN.",
    },
    guideFile: DOMAIN_GUIDE_FILES.ops,
    specFile: DOMAIN_SPEC_FILES.ops,
  },
};

export interface GroupDisplayMeta {
  title: LocalizedText;
  description: LocalizedText;
  order: number;
  multiple: boolean;
}

export const GROUP_META: Readonly<Record<string, GroupDisplayMeta>> = {
  "frontend/framework": {
    title: { en: "UI Framework", id: "Framework UI" },
    description: {
      en: "Primary frontend framework for rendering pages and components.",
      id: "Framework frontend utama untuk merender halaman dan komponen.",
    },
    order: 10,
    multiple: false,
  },
  "frontend/rendering": {
    title: { en: "Rendering & Caching Strategy", id: "Strategi Rendering & Caching" },
    description: {
      en: "How pages are built, rendered, and revalidated (SSG, CSR, SSR, ISR, or hybrid per route).",
      id: "Cara halaman dibangun, dirender, dan direvalidasi (SSG, CSR, SSR, ISR, atau hybrid per route).",
    },
    order: 20,
    multiple: false,
  },
  "frontend/topology": {
    title: { en: "Frontend Topology", id: "Topologi Frontend" },
    description: {
      en: "Single application, multi-app monorepo, or micro-frontend architecture.",
      id: "Aplikasi tunggal, monorepo multi-app, atau arsitektur micro-frontend.",
    },
    order: 30,
    multiple: false,
  },
  "frontend/styling": {
    title: { en: "Styling System", id: "Sistem Styling" },
    description: {
      en: "CSS authoring approach across components and pages.",
      id: "Pendekatan penulisan CSS untuk komponen dan halaman.",
    },
    order: 40,
    multiple: false,
  },
  "frontend/components": {
    title: { en: "Component Layer", id: "Lapisan Komponen UI" },
    description: {
      en: "Owned headless primitives, enterprise UI kit, or shared multi-app design system.",
      id: "Komponen headless milik sendiri, enterprise UI kit, atau shared design system multi-app.",
    },
    order: 50,
    multiple: false,
  },
  "frontend/state": {
    title: { en: "State, Data Fetching & Forms", id: "State, Data Fetching & Form" },
    description: {
      en: "Server fetch, client query cache, form validation, and global UI store.",
      id: "Server fetch, cache query client, validasi form, dan global UI store.",
    },
    order: 60,
    multiple: true,
  },
  "frontend/testing": {
    title: { en: "Frontend Testing Discipline", id: "Level Testing Frontend" },
    description: {
      en: "Depth of unit, component, contract, and end-to-end browser verification.",
      id: "Kedalaman unit test, component test, kontrak, dan E2E browser.",
    },
    order: 70,
    multiple: false,
  },
  "frontend/deploy": {
    title: { en: "Frontend Deployment Target", id: "Target Deploy Frontend" },
    description: {
      en: "Where and how the frontend bundle or server runtime is deployed.",
      id: "Tempat dan cara bundle atau server runtime frontend di-deploy.",
    },
    order: 80,
    multiple: false,
  },
  "frontend/addons": {
    title: { en: "Frontend Add-ons", id: "Add-ons Frontend" },
    description: {
      en: "Locale/i18n, rich content sanitization, offline IndexedDB, SEO discovery, or data-heavy UI.",
      id: "Locale/i18n, sanitasi rich content, offline IndexedDB, SEO publik, atau UI padat data.",
    },
    order: 90,
    multiple: true,
  },

  "backend/framework": {
    title: { en: "Backend Language & Framework", id: "Bahasa & Framework Backend" },
    description: {
      en: "Primary server runtime and HTTP framework.",
      id: "Runtime server dan framework HTTP utama.",
    },
    order: 10,
    multiple: false,
  },
  "backend/topology": {
    title: { en: "Backend Topology", id: "Topologi Backend" },
    description: {
      en: "Layered monolith, modular monolith, microservices, or serverless functions.",
      id: "Monolith berlapis, modular monolith, microservices, atau serverless functions.",
    },
    order: 20,
    multiple: false,
  },
  "backend/pattern": {
    title: { en: "Internal Code Architecture", id: "Pola Kode Internal" },
    description: {
      en: "Code organization style inside backend modules.",
      id: "Gaya pengorganisasian kode di dalam modul backend.",
    },
    order: 30,
    multiple: false,
  },
  "backend/jobs": {
    title: { en: "Background Jobs, Queues & Messaging", id: "Background Jobs, Queue & Messaging" },
    description: {
      en: "Async job workers, scheduled cron with locks, or event brokers.",
      id: "Worker job asinkron, cron terjadwal dengan lock, atau message broker.",
    },
    order: 40,
    multiple: true,
  },
  "backend/addons": {
    title: { en: "External Integrations & Add-ons", id: "Integrasi Eksternal & Add-ons" },
    description: {
      en: "Payment webhooks, transactional notifications, outbound HTTP resilience, search, or async exports.",
      id: "Webhook pembayaran, notifikasi transaksional, ketahanan HTTP keluar, pencarian, atau ekspor asinkron.",
    },
    order: 50,
    multiple: true,
  },
  "backend/testing": {
    title: { en: "Backend Testing Discipline", id: "Level Testing Backend" },
    description: {
      en: "Unit, integration, contract, and security regression testing depth.",
      id: "Kedalaman unit test, integration test, kontrak, dan uji regresi keamanan.",
    },
    order: 60,
    multiple: false,
  },

  "bridge/access": {
    title: { en: "Network Access Path", id: "Jalur Akses Jaringan" },
    description: {
      en: "How the frontend communicates with backend or BaaS services.",
      id: "Cara frontend berkomunikasi dengan backend atau layanan BaaS.",
    },
    order: 10,
    multiple: false,
  },
  "bridge/protocol": {
    title: { en: "API Protocol", id: "Protokol API" },
    description: {
      en: "Contract style and transport protocol between client and server.",
      id: "Gaya kontrak dan protokol transport antara client dan server.",
    },
    order: 20,
    multiple: false,
  },
  "bridge/realtime": {
    title: { en: "Realtime Communication", id: "Komunikasi Realtime" },
    description: {
      en: "Polling, Server-Sent Events (SSE), WebSocket, or request-response only.",
      id: "Polling, Server-Sent Events (SSE), WebSocket, atau request-response standar.",
    },
    order: 30,
    multiple: true,
  },
  "bridge/auth": {
    title: { en: "Authentication & Session Transport", id: "Transport Autentikasi & Sesi" },
    description: {
      en: "Session cookies, JWT, managed OAuth/OIDC, M2M API keys, or enterprise SSO.",
      id: "Session cookie, JWT, managed OAuth/OIDC, API key M2M, atau enterprise SSO.",
    },
    order: 40,
    multiple: true,
  },
  "bridge/conventions": {
    title: { en: "Shared API Conventions", id: "Konvensi API Bersama" },
    description: {
      en: "JSON casing, URL versioning, idempotency keys, and file upload patterns.",
      id: "Format casing JSON, versioning URL, kunci idempotency, dan pola unggah file.",
    },
    order: 50,
    multiple: true,
  },
  "bridge/web": {
    title: { en: "Lightweight Web Persistence Bridges", id: "Bridge Persistensi Web Ringan" },
    description: {
      en: "Cherry-pick bridges for static sites needing lightweight form or lead storage.",
      id: "Bridge cherry-pick untuk situs statis yang butuh penyimpanan form atau leads ringan.",
    },
    order: 60,
    multiple: true,
  },

  "database/engine": {
    title: { en: "Database Engine", id: "Engine Database" },
    description: {
      en: "Primary transactional database engine and hosting model.",
      id: "Engine database transaksional utama dan model hosting-nya.",
    },
    order: 10,
    multiple: false,
  },
  "database/access": {
    title: { en: "Data Access Layer", id: "Lapisan Akses Data" },
    description: {
      en: "ORM, query builder, or type-safe SQL codegen matching the backend language.",
      id: "ORM, query builder, atau codegen SQL type-safe yang cocok dengan bahasa backend.",
    },
    order: 20,
    multiple: false,
  },
  "database/migration": {
    title: { en: "Schema Migration Tool", id: "Tool Migrasi Skema" },
    description: {
      en: "Versioned database migration runner and workflow.",
      id: "Runner dan alur migrasi database berversi.",
    },
    order: 30,
    multiple: false,
  },
  "database/isolation": {
    title: { en: "Access & Role Isolation", id: "Isolasi Akses & Role" },
    description: {
      en: "Single DB role, split service roles, or Row-Level Security (RLS).",
      id: "Single role DB, pemisahan role layanan, atau Row-Level Security (RLS).",
    },
    order: 40,
    multiple: false,
  },
  "database/schema": {
    title: { en: "Schema Organization", id: "Organisasi Skema" },
    description: {
      en: "Single schema or domain-separated multi-schema layout.",
      id: "Satu skema tunggal atau pemisahan multi-skema per domain.",
    },
    order: 50,
    multiple: false,
  },
  "database/tenancy": {
    title: { en: "Tenancy Model", id: "Model Tenancy" },
    description: {
      en: "Single-tenant application or isolated multi-tenant SaaS data model.",
      id: "Aplikasi single-tenant atau model data SaaS multi-tenant terisolasi.",
    },
    order: 60,
    multiple: false,
  },
  "database/deletion": {
    title: { en: "Deletion Policy", id: "Kebijakan Penghapusan Data" },
    description: {
      en: "Soft delete with retention/unique-index rules or hard delete with audit archival.",
      id: "Soft delete dengan aturan retensi/indeks unik atau hard delete dengan arsip audit.",
    },
    order: 70,
    multiple: false,
  },
  "database/timestamp": {
    title: { en: "Timestamp Management", id: "Pengelolaan Timestamp" },
    description: {
      en: "Database trigger or application-managed updated_at handling.",
      id: "Pengelolaan updated_at lewat trigger database atau lapisan aplikasi.",
    },
    order: 80,
    multiple: false,
  },
  "database/performance": {
    title: { en: "Query Performance Discipline", id: "Disiplin Performa Query" },
    description: {
      en: "Standard query hygiene or strict EXPLAIN ANALYZE / hot-path budgets.",
      id: "Kebersihan query standar atau anggaran ketat EXPLAIN ANALYZE di jalur panas.",
    },
    order: 90,
    multiple: false,
  },
  "database/cache": {
    title: { en: "Caching Layer", id: "Lapisan Caching" },
    description: {
      en: "No cache, Redis/Valkey distributed cache, or bounded in-memory cache.",
      id: "Tanpa cache, cache terdistribusi Redis/Valkey, atau in-memory terbatas.",
    },
    order: 100,
    multiple: false,
  },
  "database/addons": {
    title: { en: "Database Add-ons", id: "Add-ons Database" },
    description: {
      en: "Connection pooler, append-only audit ledger, column encryption, zero-downtime migrations, pgvector, or partitioning.",
      id: "Connection pooler, audit ledger append-only, enkripsi kolom, migrasi zero-downtime, pgvector, atau partisi tabel.",
    },
    order: 110,
    multiple: true,
  },
  "database/replication": {
    title: { en: "Replication Topology", id: "Topologi Replikasi" },
    description: {
      en: "Single node, primary-replica read scaling, or active-active multi-primary.",
      id: "Single node, primary-replica untuk scaling baca, atau multi-primary active-active.",
    },
    order: 120,
    multiple: false,
  },
  "database/backup-dr": {
    title: { en: "Backup & Disaster Recovery", id: "Strategi Backup & Disaster Recovery" },
    description: {
      en: "Scheduled encrypted logical dumps, continuous WAL PITR, or managed cross-region DR.",
      id: "Dump logis terenkripsi terjadwal, PITR WAL berkelanjutan, atau DR lintas-region terkelola.",
    },
    order: 130,
    multiple: false,
  },

  "security/exposure": {
    title: { en: "User Exposure Profile", id: "Profil Paparan Pengguna" },
    description: {
      en: "Internal controlled users, public internet scale, or regulated high-risk systems.",
      id: "Pengguna internal terbatas, publik luas di internet, atau sistem teregulasi berisiko tinggi.",
    },
    order: 10,
    multiple: false,
  },
  "security/authorization": {
    title: { en: "Authorization Model", id: "Model Otorisasi" },
    description: {
      en: "Basic RBAC, granular permission RBAC, or tenant-isolated ABAC.",
      id: "RBAC dasar, RBAC granular berbasis izin, atau ABAC terisolasi per tenant.",
    },
    order: 20,
    multiple: false,
  },
  "security/data-protection": {
    title: { en: "Data Protection & PII Governance", id: "Proteksi Data & Tata Kelola PII" },
    description: {
      en: "Standard hygiene, governed PII lifecycle, or encrypted vault compliance.",
      id: "Kebersihan data standar, tata kelola PII, atau kepatuhan vault terenkripsi.",
    },
    order: 30,
    multiple: false,
  },
  "security/abuse-defense": {
    title: { en: "Anti-Abuse, Bot & Transaction Defense", id: "Pertahanan Anti-Abuse, Bot & Transaksi" },
    description: {
      en: "Rate limiting, bot/WAF protection, financial webhook hardening, and upload hardening.",
      id: "Rate limiting, proteksi bot/WAF, pengerasan webhook finansial, dan pengerasan unggah file.",
    },
    order: 40,
    multiple: true,
  },
  "security/devsecops": {
    title: { en: "Supply-Chain & CI Security Gates", id: "Supply-Chain & CI Security Gate" },
    description: {
      en: "Baseline dependency hygiene, automated CI SAST/secret gates, or strict SBOM/compliance gates.",
      id: "Kebersihan dependensi dasar, gate SAST/secret otomatis di CI, atau gate SBOM/kepatuhan ketat.",
    },
    order: 50,
    multiple: false,
  },
  "security/audit-trail": {
    title: { en: "Security Audit Trail", id: "Audit Trail Keamanan" },
    description: {
      en: "Auth/admin events, structured security audit logs, or tamper-evident immutable ledger.",
      id: "Event auth/admin, log audit keamanan terstruktur, atau ledger immutable anti-ubah.",
    },
    order: 60,
    multiple: false,
  },

  "observability/telemetry": {
    title: { en: "Telemetry Stack", id: "Stack Telemetry" },
    description: {
      en: "Structured logs + error tracking, metrics + dashboards, or full distributed OpenTelemetry.",
      id: "Log terstruktur + error tracking, metrik + dashboard, atau OpenTelemetry terdistribusi penuh.",
    },
    order: 10,
    multiple: false,
  },
  "observability/signals": {
    title: { en: "Monitored Signals", id: "Sinyal yang Dipantau" },
    description: {
      en: "App latency/health, security/abuse spikes, business transactions, and frontend RUM vitals.",
      id: "Kesehatan/latensi aplikasi, lonjakan keamanan/abuse, transaksi bisnis, dan RUM vitals frontend.",
    },
    order: 20,
    multiple: true,
  },
  "observability/uptime": {
    title: { en: "Uptime & Synthetic Probes", id: "Uptime & Synthetic Probe" },
    description: {
      en: "Basic health ping or multi-step synthetic user journey checks.",
      id: "Health ping dasar atau pengecekan alur pengguna sintetis multi-langkah.",
    },
    order: 30,
    multiple: false,
  },
  "observability/alerting": {
    title: { en: "Alerting & Escalation", id: "Alerting & Eskalasi" },
    description: {
      en: "Webhook alerts, tiered severity with runbooks, or SLO burn-rate on-call escalation.",
      id: "Alert webhook, severity bertingkat dengan runbook, atau eskalasi on-call SLO burn-rate.",
    },
    order: 40,
    multiple: false,
  },
  "observability/log-retention": {
    title: { en: "Log Storage & Retention", id: "Penyimpanan & Retensi Log" },
    description: {
      en: "Ephemeral rotating logs or centralized searchable storage with split security retention.",
      id: "Log rotasi lokal atau penyimpanan terpusat terindeks dengan retensi audit terpisah.",
    },
    order: 50,
    multiple: false,
  },

  "git/branching": {
    title: { en: "Branching Strategy", id: "Strategi Branching" },
    description: {
      en: "Trunk-based main workflow or main + staging promotion branches.",
      id: "Alur trunk-based di main atau promosi branch main + staging.",
    },
    order: 10,
    multiple: false,
  },
  "git/team": {
    title: { en: "Team Scale & Review Flow", id: "Skala Tim & Alur Review" },
    description: {
      en: "Solo/small team workflow or multi-role CODEOWNERS cross-review.",
      id: "Alur solo/tim kecil atau review lintas peran dengan CODEOWNERS.",
    },
    order: 20,
    multiple: false,
  },
  "git/versioning": {
    title: { en: "Versioning Strategy", id: "Strategi Versioning" },
    description: {
      en: "Single repo-wide semver tags or scoped per-package/app tags.",
      id: "Tag semver tunggal satu repo atau tag scoped per aplikasi/paket.",
    },
    order: 30,
    multiple: false,
  },
  "git/release": {
    title: { en: "Release Flow", id: "Alur Rilis" },
    description: {
      en: "Manual git tags, continuous deploy on merge, or scheduled release trains.",
      id: "Tag git manual, continuous deploy saat merge, atau release train terjadwal.",
    },
    order: 40,
    multiple: false,
  },

  "ops/topology": {
    title: { en: "Infrastructure & Scaling Topology", id: "Topologi Infrastruktur & Scaling" },
    description: {
      en: "Single VPS, separated multi-node, load-balanced multi-instance, managed PaaS, or Kubernetes.",
      id: "VPS tunggal, multi-node terpisah, multi-instance load-balanced, PaaS terkelola, atau Kubernetes.",
    },
    order: 10,
    multiple: false,
  },
  "ops/proxy": {
    title: { en: "Reverse Proxy / Load Balancer", id: "Reverse Proxy / Load Balancer" },
    description: {
      en: "TLS termination and ingress routing layer.",
      id: "Lapisan terminasi TLS dan routing ingress.",
    },
    order: 20,
    multiple: false,
  },
  "ops/secrets": {
    title: { en: "Secrets Management", id: "Manajemen Secret" },
    description: {
      en: "VPS environment files, platform-managed secrets, or centralized secret manager.",
      id: "File env di VPS, secret terkelola platform, atau secret manager terpusat.",
    },
    order: 30,
    multiple: false,
  },
  "ops/deploy-strategy": {
    title: { en: "Deploy & Rollback Strategy", id: "Strategi Deploy & Rollback" },
    description: {
      en: "Standard rolling update, zero-downtime blue-green, or canary with feature flags.",
      id: "Rolling update standar, blue-green zero-downtime, atau canary dengan feature flags.",
    },
    order: 40,
    multiple: false,
  },
  "ops/storage-cdn": {
    title: { en: "Object Storage & CDN", id: "Object Storage & CDN" },
    description: {
      en: "No external object store or S3-compatible object storage fronted by CDN.",
      id: "Tanpa object storage eksternal atau object storage kompatibel S3 dengan CDN.",
    },
    order: 50,
    multiple: false,
  },
};

export interface LocalizedGroupMeta {
  title: string;
  description: string;
  order: number;
  multiple: boolean;
}

export function getGroupMeta(
  domain: ModuleDomain,
  group: string,
  lang: Lang = DEFAULT_LANG,
): LocalizedGroupMeta {
  const key = `${domain}/${group}`;
  const found = GROUP_META[key];
  if (found) {
    return {
      title: pickText(found.title, lang),
      description: pickText(found.description, lang),
      order: found.order,
      multiple: found.multiple,
    };
  }
  const title = group
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  return {
    title,
    description: lang === "id" ? `Pilihan untuk grup ${key}.` : `Options for ${key}.`,
    order: 999,
    multiple: group === "addons",
  };
}

export function isMultiSelectGroup(domain: ModuleDomain, group: string): boolean {
  return getGroupMeta(domain, group).multiple;
}

export function sortGroupNames(domain: ModuleDomain, groups: readonly string[]): string[] {
  return [...groups].sort((a, b) => {
    const orderDiff = getGroupMeta(domain, a).order - getGroupMeta(domain, b).order;
    if (orderDiff !== 0) return orderDiff;
    return a.localeCompare(b, "en");
  });
}

export function getDomainLabel(
  domain: ModuleDomain,
  lang: Lang = DEFAULT_LANG,
): { label: string; hint: string; description: string } {
  const meta = DOMAIN_META[domain];
  return {
    label: pickText(meta.label, lang),
    hint: pickText(meta.hint, lang),
    description: pickText(meta.description, lang),
  };
}

export function getPairedSpecFile(domain: Domain): string | null {
  return isSpecDomain(domain) ? DOMAIN_SPEC_FILES[domain] : null;
}

export const CAPABILITY_LABELS: Readonly<Record<string, LocalizedText>> = {
  "lang:go": { en: "Go backend runtime", id: "Runtime backend Go" },
  "lang:node": { en: "Node.js (TypeScript) backend runtime", id: "Runtime backend Node.js (TypeScript)" },
  "lang:python": { en: "Python backend runtime", id: "Runtime backend Python" },
  "lang:rust": { en: "Rust backend runtime", id: "Runtime backend Rust" },
  "fe:nextjs": { en: "Next.js frontend framework", id: "Framework frontend Next.js" },
  "fe:react-vite": { en: "React + Vite SPA framework", id: "Framework SPA React + Vite" },
  "fe:native-web": { en: "Native HTML/CSS/JS frontend", id: "Frontend Native HTML/CSS/JS" },
  "fe:astro": { en: "Astro frontend framework", id: "Framework frontend Astro" },
  "fe:ssr-capable": { en: "SSR-capable frontend framework (Next.js or Astro)", id: "Framework frontend berkapabilitas SSR (Next.js atau Astro)" },
  "db:postgres": { en: "PostgreSQL database engine", id: "Engine database PostgreSQL" },
  "db:sqlite": { en: "SQLite / LibSQL database engine", id: "Engine database SQLite / LibSQL" },
  "db:mysql": { en: "MySQL / MariaDB database engine", id: "Engine database MySQL / MariaDB" },
  "db:mongodb": { en: "MongoDB document database engine", id: "Engine database dokumen MongoDB" },
  "db:sql": { en: "Relational SQL database engine", id: "Engine database relasional SQL" },
  "cache:redis": { en: "Redis / Valkey distributed cache", id: "Cache terdistribusi Redis / Valkey" },
  "tenant:isolation": {
    en: "Tenant isolation mechanism (RLS, multi-role, or ABAC)",
    id: "Mekanisme isolasi tenant (RLS, multi-role, atau ABAC)",
  },
  "storage:s3-cdn": { en: "S3-compatible Object Storage & CDN", id: "Object Storage kompatibel S3 & CDN" },
  "infra:multi-instance": { en: "Multi-instance load-balanced topology", id: "Topologi multi-instance dengan Load Balancer" },
  "infra:serverless": { en: "Serverless compute runtime", id: "Runtime komputasi serverless" },
};

export function formatRequirementLabel(ref: string, lang: Lang = DEFAULT_LANG): string {
  const found = CAPABILITY_LABELS[ref];
  return found ? pickText(found, lang) : `\`${ref}\``;
}
