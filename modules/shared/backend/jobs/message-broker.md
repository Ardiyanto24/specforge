---
id: backend/jobs/message-broker
domain: backend
group: jobs
title: Distributed Message Broker (Event-Driven)
description: Enterprise event streaming and messaging (RabbitMQ, NATS JetStream, or Kafka) with Transactional Outbox, schema versioning, and DLQ replay
order: 53
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - backend/jobs/none
---

## Background Jobs & Messaging: Distributed Message Broker (L4)

Use a durable message broker (**RabbitMQ**, **NATS JetStream**, or **Apache Kafka**) for decoupled multi-service event streaming and high-volume asynchronous workflows:

1. **Transactional Outbox & At-Least-Once Consumers:**
   - Never dual-write directly to the primary database and the broker in one request handler. Persist outbound events into a `outbox_events` table in the same DB transaction and publish via a reliable outbox relay or CDC connector.
   - Every consumer must be strictly **idempotent** using a deduplication table (`processed_events(event_id PRIMARY KEY)`) or idempotent state transitions, since brokers guarantee at-least-once delivery.
2. **Event Envelope, Schema Evolution & Partition Ordering:**
   - Standardize an explicit event envelope (`event_id`, `event_type`, `schema_version`, `occurred_at`, `producer`, `correlation_id`, `traceparent`, `payload`) with backward-compatible schema evolution validated in CI.
   - Choose explicit partition/routing keys (e.g. `order_id`, `tenant_id`) wherever per-entity causal ordering matters.
3. **Poison-Pill Protection & DLQ Operations:**
   - Route non-retryable deserialization/validation failures directly to a Dead-Letter Queue (DLQ) without infinite redelivery loops; apply bounded backoff retries for transient downstream faults.
   - Monitor consumer lag, DLQ depth, and redelivery rates, and maintain a documented safe DLQ replay procedure.

<!-- checklist -->
- [ ] Outbound broker events publish through a Transactional Outbox pattern with zero uncoordinated DB+broker dual-writes
- [ ] Consumers deduplicate `event_id` idempotently, validate versioned event schemas, and propagate `correlation_id` and `traceparent`
- [ ] Poison messages route to a monitored DLQ with bounded retries, lag alerting, and documented replay tooling
