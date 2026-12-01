# Contributing to Polaris NIDS

Thank you for contributing to the **Polaris Network Intrusion Detection System**! This guide outlines our development workflow, branching strategy, testing expectations, and ML quality gates.

---

## 🌿 Branching Strategy

Per our engineering standard:
- `main` — Production-ready, stable codebase.
- `feature/<feature-name>` — Feature development branches.
- `fix/<bug-name>` — Hotfix branches.

All changes must be submitted via Pull Requests targeting `main`.

---

## 🔬 ML Quality Gates

Before submitting PRs affecting the ML pipeline or model serving:
1. **Zero Data Leakage**: Preprocessing transformers (StandardScaler, OneHotEncoder) must be fitted **exclusively** on training partitions (`KDDTrain+.csv`).
2. **Model Loading Verification**: Ensure `model_manager.load_all()` succeeds without warnings or shape mismatches.
3. **Performance Baseline**:
   - Detection Rate > 95% on known attack classes where labeled data is sufficient.
   - False Alarm Rate < 5% on normal validation partitions.
4. **Artifact Versioning**: Any newly trained models must include version metadata (`rf_model_vX.joblib`, `autoencoder_vX.h5`, `ae_threshold_vX.json`, `preprocessing_metadata.json`).

---

## 🧪 Testing Checklist

All pull requests must pass the automated test suites:

```bash
# 1. Backend API & In-Memory Store tests (Jest)
cd backend
npm test

# 2. ML Service Inference tests (Pytest)
cd ..
pytest ml-service/tests

# 3. Frontend Production Build Validation (Vite)
cd frontend
npm run build
```

---

## 📜 Error Handling & Logging Standards

- Adhere to the Polaris Error Contract:
  ```json
  {
    "error": {
      "code": "INVALID_TRAFFIC_RECORD",
      "message": "Human-readable explanation",
      "requestId": "req_abc123"
    }
  }
  ```
- Do not log sensitive user information or raw packet payloads containing PII.
- Include `requestId` on all log traces for auditability.
