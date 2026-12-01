"""
Polaris NIDS — Model Loader
Loads trained ML models and preprocessing artifacts on service startup.
"""

import json
import logging
import joblib
import numpy as np
from pathlib import Path

from ..core.config import settings

logger = logging.getLogger(__name__)


class ModelManager:
    """
    Manages loading and access to all ML models and preprocessing artifacts.
    Singleton pattern — instantiated once at service startup.
    """

    def __init__(self):
        self.rf_model = None
        self.ae_model = None
        self.scaler = None
        self.label_encoder = None
        self.onehot_encoder = None
        self.ae_threshold = None
        self.preprocessing_metadata = None
        self._is_loaded = False

    def load_all(self) -> None:
        """Load all models and preprocessing artifacts from disk."""
        logger.info("Loading ML models and preprocessing artifacts...")
        model_dir = Path(settings.model_dir)

        if not model_dir.exists():
            raise FileNotFoundError(f"Model directory not found: {model_dir}")

        # 1. Load preprocessing artifacts
        logger.info(f"  Loading scaler from: {settings.scaler_path}")
        self.scaler = joblib.load(settings.scaler_path)

        logger.info(f"  Loading label encoder from: {settings.label_encoder_path}")
        self.label_encoder = joblib.load(settings.label_encoder_path)

        logger.info(f"  Loading onehot encoder from: {settings.onehot_encoder_path}")
        self.onehot_encoder = joblib.load(settings.onehot_encoder_path)

        logger.info(f"  Loading preprocessing metadata from: {settings.preprocessing_metadata_path}")
        with open(settings.preprocessing_metadata_path, "r") as f:
            self.preprocessing_metadata = json.load(f)

        # 2. Load Random Forest
        logger.info(f"  Loading Random Forest model from: {settings.rf_model_path}")
        self.rf_model = joblib.load(settings.rf_model_path)

        # 3. Load Autoencoder
        logger.info(f"  Loading Autoencoder model from: {settings.ae_model_path}")
        import tensorflow as tf
        self.ae_model = tf.keras.models.load_model(
            settings.ae_model_path, compile=False
        )
        self.ae_model.compile(optimizer="adam", loss="mse", metrics=["mae"])

        # 4. Load AE threshold
        logger.info(f"  Loading AE threshold from: {settings.ae_threshold_path}")
        with open(settings.ae_threshold_path, "r") as f:
            threshold_data = json.load(f)
            self.ae_threshold = threshold_data["threshold"]

        self._is_loaded = True
        logger.info("All models loaded successfully!")
        logger.info(f"  RF classes: {list(self.label_encoder.classes_)}")
        logger.info(f"  AE threshold: {self.ae_threshold:.6f}")
        logger.info(f"  Feature count: {len(self.preprocessing_metadata['feature_names_out'])}")

    @property
    def is_loaded(self) -> bool:
        return self._is_loaded

    @property
    def class_names(self) -> list[str]:
        if self.label_encoder is None:
            return []
        return list(self.label_encoder.classes_)

    @property
    def numeric_features(self) -> list[str]:
        if self.preprocessing_metadata is None:
            return []
        return self.preprocessing_metadata["numeric_features"]

    @property
    def categorical_features(self) -> list[str]:
        if self.preprocessing_metadata is None:
            return []
        return self.preprocessing_metadata["categorical_features"]


# Singleton model manager
model_manager = ModelManager()
