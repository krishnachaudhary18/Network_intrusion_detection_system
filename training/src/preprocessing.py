"""
Polaris NIDS — Preprocessing Module
Leak-free preprocessing pipeline: fitted ONLY on training data.
"""

import os
import json
import numpy as np
import pandas as pd
import joblib
from pathlib import Path
from sklearn.preprocessing import StandardScaler, LabelEncoder, OneHotEncoder
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline

from .data_loader import load_config


class NIDSPreprocessor:
    """
    Leak-free preprocessing pipeline for NIDS traffic data.

    Workflow:
        1. fit(train_df)        — Fit scaler & encoders on training data ONLY
        2. transform(df)        — Transform any dataset using fitted artifacts
        3. save(output_dir)     — Export fitted artifacts as .joblib files
        4. load(model_dir)      — Load previously saved artifacts

    This ensures NO data leakage from test/production data into the
    preprocessing pipeline.
    """

    def __init__(self, config: dict = None):
        if config is None:
            config = load_config()
        self.config = config

        # Feature column definitions
        self.categorical_features = config["preprocessing"]["categorical_features"]
        self.drop_columns = config["preprocessing"].get("drop_columns", [])

        # Fitted transformers (None until fit() is called)
        self.scaler = None
        self.label_encoder = None  # For attack_category → numeric
        self.onehot_encoder = None  # For categorical features
        self.feature_names = None
        self.numeric_features = None
        self._is_fitted = False

    def _identify_features(self, df: pd.DataFrame) -> None:
        """Identify numeric vs categorical feature columns."""
        # All columns except label-related and drop columns
        exclude_cols = {"label", "attack_category", "is_attack"} | set(self.drop_columns)
        feature_cols = [c for c in df.columns if c not in exclude_cols]

        self.numeric_features = [
            c for c in feature_cols if c not in self.categorical_features
        ]
        self.feature_names = feature_cols
        print(f"  Numeric features: {len(self.numeric_features)}")
        print(f"  Categorical features: {len(self.categorical_features)}")

    def fit(self, train_df: pd.DataFrame) -> "NIDSPreprocessor":
        """
        Fit the preprocessing pipeline on TRAINING data only.

        Parameters
        ----------
        train_df : pd.DataFrame
            Training DataFrame with 'attack_category' column.

        Returns
        -------
        self
        """
        print("\n🔧 Fitting preprocessing pipeline (train data only)...")

        self._identify_features(train_df)

        # 1. Fit StandardScaler on numeric features
        print("  Fitting StandardScaler on numeric features...")
        self.scaler = StandardScaler()
        self.scaler.fit(train_df[self.numeric_features].values)

        # 2. Fit OneHotEncoder on categorical features
        print("  Fitting OneHotEncoder on categorical features...")
        self.onehot_encoder = OneHotEncoder(
            sparse_output=False,
            handle_unknown="ignore",  # Handle unseen categories in test gracefully
            drop=None
        )
        self.onehot_encoder.fit(train_df[self.categorical_features])

        # 3. Fit LabelEncoder for attack categories (multi-class target)
        print("  Fitting LabelEncoder for attack categories...")
        self.label_encoder = LabelEncoder()
        self.label_encoder.fit(train_df["attack_category"])
        print(f"  Classes: {list(self.label_encoder.classes_)}")

        self._is_fitted = True
        print("✅ Preprocessing pipeline fitted successfully.\n")
        return self

    def transform(
        self, df: pd.DataFrame, include_labels: bool = True
    ) -> tuple[np.ndarray, np.ndarray | None, np.ndarray | None]:
        """
        Transform a dataset using the fitted pipeline.

        Parameters
        ----------
        df : pd.DataFrame
            DataFrame to transform (train, test, or new data).
        include_labels : bool
            If True, also return encoded labels.

        Returns
        -------
        tuple
            (X, y_multiclass, y_binary) where:
            - X: Feature matrix (numeric scaled + categorical one-hot encoded)
            - y_multiclass: Encoded attack categories (or None)
            - y_binary: Binary attack labels 0/1 (or None)
        """
        if not self._is_fitted:
            raise RuntimeError("Preprocessor not fitted. Call fit() first.")

        # 1. Scale numeric features
        X_numeric = self.scaler.transform(df[self.numeric_features].values)

        # 2. One-hot encode categorical features
        X_categorical = self.onehot_encoder.transform(df[self.categorical_features])

        # 3. Concatenate: [numeric | categorical_onehot]
        X = np.hstack([X_numeric, X_categorical])

        # 4. Encode labels if requested and available
        y_multiclass = None
        y_binary = None
        if include_labels and "attack_category" in df.columns:
            y_multiclass = self.label_encoder.transform(df["attack_category"])
            y_binary = df["is_attack"].values

        return X, y_multiclass, y_binary

    def get_feature_names_out(self) -> list[str]:
        """Get the output feature names after transformation."""
        if not self._is_fitted:
            raise RuntimeError("Preprocessor not fitted. Call fit() first.")

        cat_feature_names = self.onehot_encoder.get_feature_names_out(
            self.categorical_features
        ).tolist()
        return self.numeric_features + cat_feature_names

    def save(self, output_dir: str = None) -> dict[str, str]:
        """
        Save fitted preprocessing artifacts to disk.

        Parameters
        ----------
        output_dir : str, optional
            Directory to save artifacts. Defaults to config export.model_dir.

        Returns
        -------
        dict
            Mapping of artifact name → file path.
        """
        if not self._is_fitted:
            raise RuntimeError("Preprocessor not fitted. Call fit() first.")

        if output_dir is None:
            training_dir = Path(__file__).resolve().parent.parent  # training/
            output_dir = (training_dir / self.config["export"]["model_dir"]).resolve()
        output_dir = Path(output_dir)
        output_dir.mkdir(parents=True, exist_ok=True)

        paths = {}

        # Save scaler
        scaler_path = output_dir / self.config["export"]["scaler_name"]
        joblib.dump(self.scaler, scaler_path)
        paths["scaler"] = str(scaler_path)
        print(f"  💾 Scaler saved: {scaler_path}")

        # Save label encoder
        le_path = output_dir / self.config["export"]["label_encoder_name"]
        joblib.dump(self.label_encoder, le_path)
        paths["label_encoder"] = str(le_path)
        print(f"  💾 Label encoder saved: {le_path}")

        # Save one-hot encoder
        ohe_path = output_dir / "onehot_encoder_v1.joblib"
        joblib.dump(self.onehot_encoder, ohe_path)
        paths["onehot_encoder"] = str(ohe_path)
        print(f"  💾 OneHot encoder saved: {ohe_path}")

        # Save feature metadata
        metadata = {
            "numeric_features": self.numeric_features,
            "categorical_features": self.categorical_features,
            "feature_names_out": self.get_feature_names_out(),
            "label_classes": list(self.label_encoder.classes_),
            "drop_columns": self.drop_columns,
        }
        meta_path = output_dir / "preprocessing_metadata.json"
        with open(meta_path, "w") as f:
            json.dump(metadata, f, indent=2)
        paths["metadata"] = str(meta_path)
        print(f"  💾 Metadata saved: {meta_path}")

        return paths

    def load(self, model_dir: str = None) -> "NIDSPreprocessor":
        """
        Load previously saved preprocessing artifacts.

        Parameters
        ----------
        model_dir : str, optional
            Directory containing saved artifacts.

        Returns
        -------
        self
        """
        if model_dir is None:
            training_dir = Path(__file__).resolve().parent.parent  # training/
            model_dir = (training_dir / self.config["export"]["model_dir"]).resolve()
        model_dir = Path(model_dir)

        # Load scaler
        scaler_path = model_dir / self.config["export"]["scaler_name"]
        self.scaler = joblib.load(scaler_path)
        print(f"  📦 Scaler loaded: {scaler_path}")

        # Load label encoder
        le_path = model_dir / self.config["export"]["label_encoder_name"]
        self.label_encoder = joblib.load(le_path)
        print(f"  📦 Label encoder loaded: {le_path}")

        # Load one-hot encoder
        ohe_path = model_dir / "onehot_encoder_v1.joblib"
        self.onehot_encoder = joblib.load(ohe_path)
        print(f"  📦 OneHot encoder loaded: {ohe_path}")

        # Load metadata
        meta_path = model_dir / "preprocessing_metadata.json"
        with open(meta_path, "r") as f:
            metadata = json.load(f)
        self.numeric_features = metadata["numeric_features"]
        self.categorical_features = metadata["categorical_features"]
        self.feature_names = self.numeric_features + self.categorical_features
        self.drop_columns = metadata.get("drop_columns", [])

        self._is_fitted = True
        print("✅ Preprocessing artifacts loaded successfully.\n")
        return self


def get_normal_traffic(X: np.ndarray, y_binary: np.ndarray) -> np.ndarray:
    """
    Extract only normal traffic samples (for Autoencoder training).

    Parameters
    ----------
    X : np.ndarray
        Feature matrix.
    y_binary : np.ndarray
        Binary labels (0=normal, 1=attack).

    Returns
    -------
    np.ndarray
        Feature matrix containing only normal traffic.
    """
    normal_mask = y_binary == 0
    X_normal = X[normal_mask]
    print(f"  Normal traffic samples: {X_normal.shape[0]} / {X.shape[0]} "
          f"({X_normal.shape[0]/X.shape[0]:.1%})")
    return X_normal


if __name__ == "__main__":
    from .data_loader import load_nsl_kdd, map_attack_categories

    # Load and prepare data
    config = load_config()
    train_df, test_df = load_nsl_kdd(config=config)
    train_df = map_attack_categories(train_df, config)
    test_df = map_attack_categories(test_df, config)

    # Fit preprocessor on TRAINING data only
    preprocessor = NIDSPreprocessor(config)
    preprocessor.fit(train_df)

    # Transform both splits
    X_train, y_train_multi, y_train_bin = preprocessor.transform(train_df)
    X_test, y_test_multi, y_test_bin = preprocessor.transform(test_df)

    print(f"X_train shape: {X_train.shape}")
    print(f"X_test shape:  {X_test.shape}")
    print(f"Output features: {len(preprocessor.get_feature_names_out())}")

    # Save artifacts
    preprocessor.save()
