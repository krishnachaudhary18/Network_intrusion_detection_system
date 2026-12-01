"""
Polaris NIDS — ML Service Configuration
Settings loaded from environment variables via pydantic-settings.
"""

import os
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # Service
    app_name: str = "Polaris NIDS ML Service"
    app_version: str = "1.0.0"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8000

    # Model paths
    model_dir: str = os.environ.get(
        "MODEL_DIR",
        str(Path(__file__).resolve().parent.parent.parent.parent / "models"),
    )
    rf_model_name: str = "rf_model_v1.joblib"
    ae_model_name: str = "autoencoder_v1.h5"
    scaler_name: str = "scaler_v1.joblib"
    label_encoder_name: str = "label_encoder_v1.joblib"
    onehot_encoder_name: str = "onehot_encoder_v1.joblib"
    ae_threshold_name: str = "ae_threshold_v1.json"
    preprocessing_metadata_name: str = "preprocessing_metadata.json"

    # Inference
    ae_threshold_percentile: float = 95.0

    model_config = SettingsConfigDict(
        env_prefix="ML_SERVICE_",
        env_file=".env",
        extra="ignore",
    )

    @property
    def rf_model_path(self) -> Path:
        return Path(self.model_dir) / self.rf_model_name

    @property
    def ae_model_path(self) -> Path:
        return Path(self.model_dir) / self.ae_model_name

    @property
    def scaler_path(self) -> Path:
        return Path(self.model_dir) / self.scaler_name

    @property
    def label_encoder_path(self) -> Path:
        return Path(self.model_dir) / self.label_encoder_name

    @property
    def onehot_encoder_path(self) -> Path:
        return Path(self.model_dir) / self.onehot_encoder_name

    @property
    def ae_threshold_path(self) -> Path:
        return Path(self.model_dir) / self.ae_threshold_name

    @property
    def preprocessing_metadata_path(self) -> Path:
        return Path(self.model_dir) / self.preprocessing_metadata_name


# Singleton settings instance
settings = Settings()
