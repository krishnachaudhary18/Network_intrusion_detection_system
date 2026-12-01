# ADR-002: React/Node instead of Streamlit

**Status**: Accepted  
**Date**: 2026-09-23  
**Decision Makers**: Project Team (Aman Kumar, Krishna Kumar)

## Context
The project brief originally suggested Streamlit as a fast prototyping option for data science visualization. However, our requirements include:
- Real-time WebSocket streaming of live network intrusion alerts.
- Dedicated SOC analyst workflow with granular alert inspection, filtering, and export (CSV/JSON).
- Clear separation of concerns between presentation, API gateway, and ML serving.
- Production-readiness and responsive modern UX matching a commercial SOC tool.

## Decision
We adopt **React** (Vite) for the frontend analyst dashboard and **Node.js/Express** for the public API gateway and WebSocket streaming layer. Python is scoped strictly to the ML training pipeline and the FastAPI internal inference service.

## Consequences
### Positive
- Full custom analyst-facing product matching professional SOC interface expectations.
- High-performance WebSocket broadcasting with sub-millisecond dispatch to multiple connected analysts.
- Decouples client presentation lifecycle from Python model serving.
- Clean REST API gateway architecture for future integrations (SIEM, syslog).

### Negative
- Multi-tier stack requires managing Node.js and Python runtimes simultaneously.
- Orchestration requires Docker Compose for unified multi-container management.
