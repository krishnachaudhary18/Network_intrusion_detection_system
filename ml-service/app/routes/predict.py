"""
Polaris NIDS — Prediction Routes
FastAPI endpoints for ML inference and health checks.
"""

import logging
from fastapi import APIRouter, HTTPException

from ..models.loader import model_manager
from ..models.schemas import (
    PredictionRequest,
    PredictionResponse,
    HealthResponse,
)
from ..services.prediction_service import prediction_service

logger = logging.getLogger(__name__)

router = APIRouter()


@router.post("/predict", response_model=PredictionResponse)
@router.post("/internal/predict", response_model=PredictionResponse)
async def predict(request: PredictionRequest):
    """
    Run dual-model prediction (Random Forest + Autoencoder) on traffic records.

    Accepts a batch of traffic feature records and returns per-record
    predictions including RF classification, AE anomaly scores, combined
    verdict, and severity level.
    """
    if not model_manager.is_loaded:
        raise HTTPException(
            status_code=503,
            detail="Models not loaded yet. Service is starting up.",
        )

    try:
        predictions = prediction_service.predict(request.records)

        attack_count = sum(1 for p in predictions if p.combined_verdict == "ATTACK")
        suspicious_count = sum(1 for p in predictions if p.combined_verdict == "SUSPICIOUS")
        normal_count = sum(1 for p in predictions if p.combined_verdict == "NORMAL")

        return PredictionResponse(
            predictions=predictions,
            total_records=len(predictions),
            attack_count=attack_count,
            normal_count=normal_count,
            suspicious_count=suspicious_count,
        )

    except Exception as e:
        logger.error(f"Prediction failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    Health check endpoint reporting model load status.
    """
    return HealthResponse(
        status="healthy" if model_manager.is_loaded else "starting",
        models_loaded=model_manager.is_loaded,
        rf_model="loaded" if model_manager.rf_model is not None else "not loaded",
        ae_model="loaded" if model_manager.ae_model is not None else "not loaded",
        version="1.0.0",
    )
