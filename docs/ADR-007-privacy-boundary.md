# ADR-007: Privacy Boundary and Data Sanitization

**Status**: Accepted  
**Date**: 2026-09-23  
**Decision Makers**: Project Team

## Context
Network traffic logs can inadvertently contain Personally Identifiable Information (PII), credentials, or internal network topology details that must not be leaked into public repositories or model serving logs.

## Decision
The system exclusively trains, evaluates, and tests against the **pre-anonymized public NSL-KDD benchmark dataset**. Server logs record only metadata (record index, verdict, latency, model version) and never expose raw packet payloads or sensitive analyst identity information.

## Consequences
### Positive
- Strict compliance with data protection and privacy standards.
- Zero risk of PII leakage in application logs or demonstration data.
- Safe for academic evaluation, open-source distribution, and public demonstrations.
