# ADR-001: Dual-Model Approach for Network Intrusion Detection

**Status**: Accepted  
**Date**: 2026-09-23  
**Decision Makers**: Project Team

## Context

Network intrusion detection requires identifying both **known attack patterns** and **novel/zero-day threats**. A single-model approach creates a critical blind spot:

- A **supervised classifier** alone can only detect attack types present in training data
- An **unsupervised anomaly detector** alone struggles to classify specific attack categories

## Decision

We adopt a **dual-model architecture** combining:

1. **Random Forest Classifier** (Supervised) — Trained on labeled NSL-KDD data to classify traffic into 5 categories: Normal, DoS, Probe, R2L, U2R
2. **Autoencoder** (Unsupervised) — Trained exclusively on normal traffic to detect anomalies via reconstruction error (RMSE)

### Inference Logic

For each traffic record, both models run in parallel:

```
Input → [Preprocessing] → ┬→ [Random Forest] → Classification + Confidence
                           └→ [Autoencoder]   → RMSE Score + Anomaly Flag
                                                       ↓
                                              [Combined Verdict]
```

**Combined verdict rules**:
- If RF predicts "Normal" AND AE RMSE < threshold → **NORMAL**
- If RF predicts an attack class → **ATTACK** (with RF classification)
- If RF predicts "Normal" BUT AE RMSE ≥ threshold → **SUSPICIOUS** (potential novel attack)

## Consequences

### Positive
- Catches novel attacks that the RF has never seen (via AE reconstruction error)
- Provides specific attack categorization for known threats (via RF)
- The "suspicious" category provides actionable alerts for SOC analysts
- Each model can be evaluated and improved independently

### Negative
- Increased inference latency (two model passes)
- More complex preprocessing pipeline (must maintain two sets of input expectations)
- Threshold tuning for the autoencoder requires careful calibration

### Mitigations
- Both models share the same preprocessing pipeline (scaler, encoders)
- Inference runs in parallel to minimize latency
- AE threshold is determined empirically from the 95th percentile of normal traffic reconstruction error
