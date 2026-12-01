# ADR-005: Two-Stage Detection Pipeline

**Status**: Accepted  
**Date**: 2026-09-23  
**Decision Makers**: Project Team

## Context
Running both a Random Forest classifier and an Autoencoder anomaly detector requires that both models receive identical, properly preprocessed data. If preprocessing is performed differently for each model, discrepancies in scaling or encoding can invalidate the combined verdict.

## Decision
We implement a **single, unified preprocessing stage** (StandardScaler for numerical features, OneHotEncoder for categorical features) that transforms raw connection records once into a unified numeric vector $X \in \mathbb{R}^d$. This transformed vector is then concurrently passed to both the Random Forest and the Autoencoder.

## Consequences
### Positive
- Strict parity: both models evaluate identical feature spaces.
- Preprocessing artifacts (scaler, encoders) are fitted strictly on training data with zero test leakage.
- Simplifies inference service runtime and eliminates redundant transformations.
