"""
Polaris NIDS — Prediction Service
Dual-model inference: Random Forest classification + Autoencoder anomaly detection.
Implements the combined verdict logic from ADR-001.
"""

import logging
import numpy as np
import pandas as pd

from ..models.loader import model_manager
from ..models.schemas import TrafficFeatureInput, PredictionResult

logger = logging.getLogger(__name__)


class PredictionService:
    """
    Orchestrates the dual-model inference pipeline:
      1. Preprocess raw traffic features
      2. Run Random Forest → classification + confidence
      3. Run Autoencoder → reconstruction error (RMSE) + anomaly flag
      4. Combine verdicts per ADR-001 rules
    """

    def preprocess(self, records: list[TrafficFeatureInput]) -> np.ndarray:
        """
        Preprocess raw traffic feature records into model-ready input.

        Applies the same pipeline used during training:
          - Standard scaling on numeric features
          - One-hot encoding on categorical features (protocol_type, service, flag)
          - Concatenation: [scaled_numeric | one_hot_categorical]

        Parameters
        ----------
        records : list[TrafficFeatureInput]
            Raw traffic feature records from the API request.

        Returns
        -------
        np.ndarray
            Preprocessed feature matrix (n_samples, n_features).
        """
        mm = model_manager

        # Convert Pydantic models to DataFrame
        records_dicts = [r.model_dump() for r in records]
        df = pd.DataFrame(records_dicts)

        # Separate numeric and categorical features
        numeric_features = mm.numeric_features
        categorical_features = mm.categorical_features

        # 1. Scale numeric features
        X_numeric = mm.scaler.transform(df[numeric_features].values)

        # 2. One-hot encode categorical features
        X_categorical = mm.onehot_encoder.transform(df[categorical_features])

        # 3. Concatenate
        X = np.hstack([X_numeric, X_categorical])

        logger.debug(f"Preprocessed {len(records)} records → shape {X.shape}")
        return X

    def predict_rf(self, X: np.ndarray) -> list[dict]:
        """
        Run Random Forest classifier on preprocessed data.

        Parameters
        ----------
        X : np.ndarray
            Preprocessed feature matrix.

        Returns
        -------
        list[dict]
            Per-sample results with keys: prediction, confidence, probabilities.
        """
        mm = model_manager
        class_names = mm.class_names

        predictions = mm.rf_model.predict(X)
        probabilities = mm.rf_model.predict_proba(X)

        results = []
        for i in range(len(predictions)):
            pred_label = mm.label_encoder.inverse_transform([predictions[i]])[0]
            proba = probabilities[i]
            confidence = float(np.max(proba))
            proba_dict = {
                class_names[j]: float(proba[j]) for j in range(len(class_names))
            }
            results.append({
                "prediction": pred_label,
                "confidence": confidence,
                "probabilities": proba_dict,
            })

        return results

    def predict_ae(self, X: np.ndarray) -> list[dict]:
        """
        Run Autoencoder anomaly detection on preprocessed data.

        Computes reconstruction error (RMSE) and flags anomalies
        based on the trained threshold.

        Parameters
        ----------
        X : np.ndarray
            Preprocessed feature matrix.

        Returns
        -------
        list[dict]
            Per-sample results with keys: rmse, is_anomaly, threshold.
        """
        mm = model_manager
        threshold = mm.ae_threshold

        reconstructions = mm.ae_model.predict(X, verbose=0)
        rmse_scores = np.sqrt(np.mean((X - reconstructions) ** 2, axis=1))

        results = []
        for i in range(len(rmse_scores)):
            rmse = float(rmse_scores[i])
            results.append({
                "rmse": rmse,
                "is_anomaly": rmse > threshold,
                "threshold": float(threshold),
            })

        return results

    def combine_verdict(self, rf_result: dict, ae_result: dict) -> str:
        """
        Combine RF and AE results into a final verdict per ADR-001.

        Rules:
          - RF predicts "normal" AND AE RMSE < threshold → NORMAL
          - RF predicts an attack class → ATTACK
          - RF predicts "normal" BUT AE RMSE ≥ threshold → SUSPICIOUS

        Parameters
        ----------
        rf_result : dict
            Single RF prediction result.
        ae_result : dict
            Single AE prediction result.

        Returns
        -------
        str
            "NORMAL", "ATTACK", or "SUSPICIOUS"
        """
        rf_prediction = rf_result["prediction"].lower()
        ae_is_anomaly = ae_result["is_anomaly"]

        if rf_prediction != "normal":
            return "ATTACK"
        elif ae_is_anomaly:
            return "SUSPICIOUS"
        else:
            return "NORMAL"

    def assign_severity(
        self,
        verdict: str,
        rf_confidence: float,
        ae_rmse: float,
        ae_threshold: float,
    ) -> str:
        """
        Assign a severity level based on the combined verdict and model scores.

        Severity mapping:
          - NORMAL → LOW
          - SUSPICIOUS → MEDIUM (or HIGH if AE RMSE >> threshold)
          - ATTACK with low confidence → MEDIUM
          - ATTACK with high confidence → HIGH or CRITICAL

        Parameters
        ----------
        verdict : str
            Combined verdict (NORMAL, ATTACK, SUSPICIOUS).
        rf_confidence : float
            Random Forest prediction confidence.
        ae_rmse : float
            Autoencoder reconstruction error.
        ae_threshold : float
            Autoencoder anomaly threshold.

        Returns
        -------
        str
            "LOW", "MEDIUM", "HIGH", or "CRITICAL"
        """
        if verdict == "NORMAL":
            return "LOW"

        if verdict == "SUSPICIOUS":
            # How far above threshold?
            ratio = ae_rmse / ae_threshold if ae_threshold > 0 else 1.0
            if ratio > 2.0:
                return "HIGH"
            return "MEDIUM"

        # ATTACK verdict
        if rf_confidence >= 0.9:
            return "CRITICAL"
        elif rf_confidence >= 0.7:
            return "HIGH"
        else:
            return "MEDIUM"

    def predict(self, records: list[TrafficFeatureInput]) -> list[PredictionResult]:
        """
        Full dual-model prediction pipeline.

        Parameters
        ----------
        records : list[TrafficFeatureInput]
            Raw traffic feature records.

        Returns
        -------
        list[PredictionResult]
            Combined prediction results for each record.
        """
        # 1. Preprocess
        X = self.preprocess(records)

        # 2. Run both models
        rf_results = self.predict_rf(X)
        ae_results = self.predict_ae(X)

        # 3. Combine results
        predictions = []
        for rf_res, ae_res in zip(rf_results, ae_results):
            verdict = self.combine_verdict(rf_res, ae_res)
            severity = self.assign_severity(
                verdict, rf_res["confidence"], ae_res["rmse"], ae_res["threshold"]
            )

            predictions.append(PredictionResult(
                rf_prediction=rf_res["prediction"],
                rf_confidence=rf_res["confidence"],
                rf_probabilities=rf_res["probabilities"],
                ae_rmse=ae_res["rmse"],
                ae_is_anomaly=ae_res["is_anomaly"],
                ae_threshold=ae_res["threshold"],
                combined_verdict=verdict,
                severity=severity,
            ))

        logger.info(
            f"Predicted {len(predictions)} records: "
            f"{sum(1 for p in predictions if p.combined_verdict == 'ATTACK')} attacks, "
            f"{sum(1 for p in predictions if p.combined_verdict == 'SUSPICIOUS')} suspicious, "
            f"{sum(1 for p in predictions if p.combined_verdict == 'NORMAL')} normal"
        )

        return predictions


# Singleton service instance
prediction_service = PredictionService()
