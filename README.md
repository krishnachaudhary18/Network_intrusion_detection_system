# Polaris NIDS — Network Intrusion Detection System

A full-stack Network Intrusion Detection System featuring a **dual-model ML approach** (Random Forest + Autoencoder), served through a FastAPI microservice, orchestrated by a Node.js/Express backend, and visualized via a React SOC analyst dashboard — all containerized with Docker Compose.

---

## 🏗️ Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   React          │────▶│  Node.js/Express │────▶│  FastAPI         │
│   Dashboard      │◀────│  Backend API     │◀────│  ML Service      │
│   (Port 5173)    │     │  (Port 3001)     │     │  (Port 8000)     │
└─────────────────┘     └──────┬───────────┘     └──────┬──────────┘
                               │                        │
                        ┌──────▼───────────┐     ┌──────▼──────────┐
                        │   PostgreSQL      │     │  Model Artifacts │
                        │   Database        │     │  (RF + AE)       │
                        └──────────────────┘     └─────────────────┘
```

## 🔬 ML Models

| Model | Type | Purpose | Training Data |
|-------|------|---------|---------------|
| **Random Forest** | Supervised Classifier | Classify attacks into categories (Normal, DoS, Probe, R2L, U2R) | NSL-KDD (labeled) |
| **Autoencoder** | Unsupervised Anomaly Detector | Detect novel/unknown attacks via reconstruction error (RMSE) | NSL-KDD (normal traffic only) |

## 📁 Project Structure

```
nids-project/
├── docs/              # Architecture docs & ADRs
├── training/          # ML training pipeline (notebooks, src, configs)
├── ml-service/        # FastAPI inference microservice
├── backend/           # Node.js/Express public API + WebSocket
├── frontend/          # React dashboard (Vite, dark cyber design system)
├── data/              # Raw & processed datasets, sample traffic CSVs
├── models/            # Versioned model artifacts
├── scripts/           # Utility scripts (data download, sample generator, inference tests)
├── docker-compose.yml
└── docker-compose.dev.yml
```

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Docker & Docker Compose (optional for containerized run)

### Running with Docker Compose

```bash
# Production mode
docker-compose up --build

# Development mode (with live reload)
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up
```

Access the services:
- **Frontend Dashboard**: `http://localhost:5173` (or `http://localhost:80` in Docker)
- **Backend API**: `http://localhost:3001`
- **ML Service Docs**: `http://localhost:8000/docs`

### Running Locally (Without Docker)

1. **ML Service**:
   ```bash
   cd ml-service
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
   ```

2. **Backend API**:
   ```bash
   cd backend
   npm install
   npm run dev
   ```

3. **Frontend Dashboard**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

### 🧪 Testing Detection
Once running, open the **Detection** page on the frontend and drag-and-drop `data/sample_traffic.csv` (or `data/sample_traffic_small.csv`) to trigger real-time dual-model analysis and view alerts streamed via WebSocket.

### Running Test Suites

- **Backend tests** (Jest):
  ```bash
  cd backend && npm test
  ```
- **ML Service tests** (Pytest):
  ```bash
  pytest ml-service/tests
  ```
- **Frontend build test**:
  ```bash
  cd frontend && npm run build
  ```

### Running the ML Training Pipeline

```bash
cd training
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Download the NSL-KDD dataset
python ../scripts/download_data.py

# Run training
python -m src.random_forest
python -m src.autoencoder
python -m src.evaluation
```

## 📊 Dashboard Pages

1. **Detection** — Upload CSV traffic data, run predictions, view live alert stream
2. **Data Insights** — EDA visualizations (class distribution, feature correlations)
3. **Model Evaluation** — Side-by-side RF vs. Autoencoder metrics, confusion matrix, ROC curves
4. **About** — Architecture overview, limitations, and future work

## 📝 Key Design Decisions

- **ADR-001**: Dual-model approach combining supervised classification with unsupervised anomaly detection
- **Leak-free preprocessing**: Scaler and encoders fitted strictly on training data
- **Internal ML service**: FastAPI serves predictions internally; Express API is the public gateway

## 📄 License

This project is for educational and research purposes.
