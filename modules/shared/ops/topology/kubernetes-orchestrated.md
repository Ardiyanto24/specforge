---
id: ops/topology/kubernetes-orchestrated
domain: ops
group: topology
title: Kubernetes Orchestrated Cluster
description: Enterprise container orchestration via declarative GitOps manifests/Helm charts, Pod Disruption Budgets, HPA, NetworkPolicies, and workload identity isolation
order: 24
disciplines:
  - shared
min_level: L4
max_level: L4
conflicts:
  - ops/topology/single-node-colocated
  - ops/topology/multi-node-separated
  - ops/topology/multi-instance-load-balanced
  - ops/topology/paas-serverless-managed
  - database/engine/sqlite-local
  - database/cache/in-memory-local
---

## Infrastructure Topology: Kubernetes Orchestrated

Operate multi-service workloads on managed Kubernetes (EKS, GKE, AKS, or hardened self-managed clusters) using strictly declarative GitOps governance:

1. **Pod Hardening, Probes & Resilience Budgets:**
   - Pin all container images by immutable digest (`image@sha256:...`), enforce `runAsNonRoot: true`, `readOnlyRootFilesystem: true`, `allowPrivilegeEscalation: false`, and drop all unneeded Linux capabilities.
   - Define explicit CPU/memory `requests` and `limits`, distinct `livenessProbe` (`/healthz`), `readinessProbe` (`/readyz`), `preStop` sleep hooks for endpoint deregistration draining, **PodDisruptionBudgets (PDB)** (`minAvailable` / `maxUnavailable`), and topology spread constraints across Availability Zones.
2. **GitOps, NetworkPolicies & Workload Identity:**
   - Reconcile cluster manifests/Helm charts exclusively via GitOps (Argo CD or Flux) from versioned Git repos; forbid manual `kubectl apply` / `kubectl edit` mutations in production clusters.
   - Enforce default-deny Kubernetes `NetworkPolicy` per namespace allowing only explicit ingress/egress service paths, and authenticate pods to cloud KMS/DB/S3 via Workload Identity (IRSA/GKE Workload Identity) rather than static cloud access keys.
   - Run database migrations via explicit Kubernetes `Job` hooks (or Helm pre-upgrade jobs with `backoffLimit`) never inside application pod startup commands.

<!-- checklist -->
- [ ] All Deployments enforce non-root read-only security contexts, explicit resource requests/limits, `/healthz` + `/readyz` probes, `preStop` draining, and PodDisruptionBudgets across AZs
- [ ] Cluster state reconciles declaratively via GitOps with default-deny `NetworkPolicy` rules and Workload Identity (zero static cloud keys)
- [ ] Database migrations run as explicit pre-upgrade Kubernetes Jobs and production images are pinned by immutable `@sha256` digest
