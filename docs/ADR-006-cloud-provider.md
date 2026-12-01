# ADR-006: Cloud Deployment & Containerization Strategy

**Status**: Accepted  
**Date**: 2026-09-23  
**Decision Makers**: Project Team

## Context
The system must be deployable to modern cloud infrastructure (AWS ECS, Google Cloud Run, Azure Container Apps, or self-hosted VMs) without platform-specific lock-in.

## Decision
We standardize the multi-tier deployment using **Docker & Docker Compose**:
- `ml-service`: Python 3.10-slim container with health check.
- `backend`: Node 18-alpine production container.
- `frontend`: Multi-stage build with Nginx reverse proxy and SPA fallback routing.

## Consequences
### Positive
- Fully reproducible local development and production cloud deployment.
- Declarative orchestration with zero manual runtime dependencies on host machines.
- Seamless horizontal scalability per service.
