# ADR-003: FastAPI as Internal Inference Service

**Status**: Accepted  
**Date**: 2026-09-23  
**Decision Makers**: Project Team

## Context
Model weights (scikit-learn Random Forest and TensorFlow Autoencoder) are natively executed in Python. Exposing model inference directly to public clients introduces serialization vulnerabilities, bypasses rate limiting, and ties model lifecycle to client authentication.

## Decision
We isolate model inference in an **internal FastAPI microservice** (`ml-service`) that is accessible only by the Node.js/Express backend. All public requests pass through Node.js for authentication, rate limiting, and input normalization before reaching FastAPI.

## Consequences
### Positive
- FastAPI provides strict typed request/response validation via Pydantic models.
- Python memory management and GPU/CPU acceleration are isolated from client-facing Node.js event loop.
- Independent scaling: ML inference service can be scaled horizontally behind an internal load balancer.

### Negative
- One additional internal network hop (HTTP JSON) between Node.js and FastAPI.
