"""
Polaris NIDS — Autoencoder Anomaly Detection Module
Unsupervised anomaly detection trained on normal traffic only.
"""

import os
import json
import numpy as np
from pathlib import Path

from .data_loader import load_config, load_nsl_kdd, map_attack_categories
from .preprocessing import NIDSPreprocessor, get_normal_traffic


def build_autoencoder(input_dim: int, config: dict = None):
    """
    Build a Keras autoencoder model.

    Architecture: Input → Encoder(64→32→16) → Decoder(32→64) → Output

    Parameters
    ----------
    input_dim : int
        Number of input features.
    config : dict, optional
        Training config with autoencoder hyperparameters.

    Returns
    -------
    tensorflow.keras.Model
        Compiled autoencoder model.
    """
    # Import TensorFlow lazily to avoid slow startup for non-AE tasks
    import tensorflow as tf
    from tensorflow import keras
    from tensorflow.keras import layers

    if config is None:
        config = load_config()

    ae_config = config["autoencoder"]
    encoding_dims = ae_config["encoding_dims"]
    decoding_dims = ae_config["decoding_dims"]
    activation = ae_config["activation"]
    output_activation = ae_config["output_activation"]

    # Build encoder
    inputs = keras.Input(shape=(input_dim,), name="encoder_input")
    x = inputs
    for i, dim in enumerate(encoding_dims):
        x = layers.Dense(dim, activation=activation, name=f"encoder_{i}")(x)

    # Bottleneck
    bottleneck = x

    # Build decoder
    for i, dim in enumerate(decoding_dims):
        x = layers.Dense(dim, activation=activation, name=f"decoder_{i}")(x)

    # Output layer (same dimension as input)
    outputs = layers.Dense(input_dim, activation=output_activation, name="decoder_output")(x)

    # Create model
    autoencoder = keras.Model(inputs=inputs, outputs=outputs, name="nids_autoencoder")

    # Compile
    autoencoder.compile(
        optimizer=ae_config["optimizer"],
        loss=ae_config["loss"],
        metrics=["mae"],
    )

    print(f"\n🧠 Autoencoder architecture:")
    print(f"  Input dim: {input_dim}")
    print(f"  Encoder: {input_dim} → {' → '.join(map(str, encoding_dims))}")
    print(f"  Decoder: {encoding_dims[-1]} → {' → '.join(map(str, decoding_dims))} → {input_dim}")
    autoencoder.summary()

    return autoencoder


def train_autoencoder(
    X_normal: np.ndarray,
    config: dict = None,
) -> tuple:
    """
    Train autoencoder on normal traffic only.

    Parameters
    ----------
    X_normal : np.ndarray
        Feature matrix containing ONLY normal traffic samples.
    config : dict, optional
        Training config.

    Returns
    -------
    tuple
        (trained_model, training_history, threshold)
    """
    import tensorflow as tf
    from tensorflow.keras.callbacks import EarlyStopping

    if config is None:
        config = load_config()

    ae_config = config["autoencoder"]
    input_dim = X_normal.shape[1]

    # Build model
    autoencoder = build_autoencoder(input_dim, config)

    # Callbacks
    callbacks = []
    es_config = ae_config.get("early_stopping", {})
    if es_config:
        early_stop = EarlyStopping(
            monitor="val_loss",
            patience=es_config.get("patience", 5),
            restore_best_weights=es_config.get("restore_best_weights", True),
            verbose=1,
        )
        callbacks.append(early_stop)

    # Train (only on normal traffic — reconstructing itself)
    print(f"\n🚀 Training autoencoder on {X_normal.shape[0]} normal traffic samples...")
    history = autoencoder.fit(
        X_normal, X_normal,  # Input = Target (reconstruction task)
        epochs=ae_config["epochs"],
        batch_size=ae_config["batch_size"],
        validation_split=ae_config["validation_split"],
        callbacks=callbacks,
        verbose=1,
    )

    # Compute reconstruction error on training normal data
    reconstructions = autoencoder.predict(X_normal, verbose=0)
    rmse_scores = np.sqrt(np.mean((X_normal - reconstructions) ** 2, axis=1))

    # Set threshold at configured percentile of normal traffic RMSE
    percentile = ae_config.get("threshold_percentile", 95)
    threshold = float(np.percentile(rmse_scores, percentile))

    print(f"\n📊 Normal traffic RMSE statistics:")
    print(f"  Mean:  {rmse_scores.mean():.6f}")
    print(f"  Std:   {rmse_scores.std():.6f}")
    print(f"  Min:   {rmse_scores.min():.6f}")
    print(f"  Max:   {rmse_scores.max():.6f}")
    print(f"  {percentile}th percentile (threshold): {threshold:.6f}")
    print("✅ Autoencoder training complete.")

    return autoencoder, history, threshold


def compute_anomaly_scores(
    autoencoder, X: np.ndarray
) -> np.ndarray:
    """
    Compute reconstruction error (RMSE) for each sample.

    Parameters
    ----------
    autoencoder : keras.Model
        Trained autoencoder model.
    X : np.ndarray
        Feature matrix to score.

    Returns
    -------
    np.ndarray
        RMSE score for each sample.
    """
    reconstructions = autoencoder.predict(X, verbose=0)
    rmse_scores = np.sqrt(np.mean((X - reconstructions) ** 2, axis=1))
    return rmse_scores


def save_autoencoder(
    autoencoder,
    threshold: float,
    history,
    config: dict = None,
    output_dir: str = None,
) -> dict[str, str]:
    """
    Save the trained autoencoder model, threshold, and training history.

    Parameters
    ----------
    autoencoder : keras.Model
        Trained autoencoder.
    threshold : float
        Anomaly detection threshold.
    history : keras.callbacks.History
        Training history.
    config : dict, optional
        Training config.
    output_dir : str, optional
        Directory to save artifacts.

    Returns
    -------
    dict
        Mapping of artifact name → file path.
    """
    if config is None:
        config = load_config()

    if output_dir is None:
        training_dir = Path(__file__).resolve().parent.parent  # training/
        output_dir = (training_dir / config["export"]["model_dir"]).resolve()
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    paths = {}

    # Save Keras model
    model_path = output_dir / config["export"]["ae_model_name"]
    autoencoder.save(model_path)
    paths["model"] = str(model_path)
    print(f"\n💾 Autoencoder model saved: {model_path}")

    # Save threshold
    threshold_path = output_dir / config["export"]["ae_threshold_name"]
    threshold_data = {
        "threshold": threshold,
        "percentile": config["autoencoder"].get("threshold_percentile", 95),
        "description": "RMSE threshold for anomaly detection. Samples with RMSE > threshold are flagged as anomalies.",
    }
    with open(threshold_path, "w") as f:
        json.dump(threshold_data, f, indent=2)
    paths["threshold"] = str(threshold_path)
    print(f"💾 Threshold saved: {threshold_path}")

    # Save training history
    artifacts_dir = output_dir.parent / "training" / "artifacts"
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    history_path = artifacts_dir / "ae_training_history.json"
    history_data = {k: [float(v) for v in vals] for k, vals in history.history.items()}
    with open(history_path, "w") as f:
        json.dump(history_data, f, indent=2)
    paths["history"] = str(history_path)
    print(f"💾 Training history saved: {history_path}")

    return paths


if __name__ == "__main__":
    # End-to-end Autoencoder training
    config = load_config()

    # 1. Load data
    print("=" * 60)
    print("Phase 1: Loading NSL-KDD dataset")
    print("=" * 60)
    train_df, test_df = load_nsl_kdd(config=config)
    train_df = map_attack_categories(train_df, config)
    test_df = map_attack_categories(test_df, config)

    # 2. Preprocess (leak-free)
    print("\n" + "=" * 60)
    print("Phase 2: Preprocessing (leak-free)")
    print("=" * 60)
    preprocessor = NIDSPreprocessor(config)
    preprocessor.fit(train_df)
    X_train, _, y_train_bin = preprocessor.transform(train_df)
    X_test, _, y_test_bin = preprocessor.transform(test_df)

    # 3. Extract normal traffic ONLY for AE training
    print("\n" + "=" * 60)
    print("Phase 3: Extracting normal traffic")
    print("=" * 60)
    X_normal = get_normal_traffic(X_train, y_train_bin)

    # 4. Train autoencoder
    print("\n" + "=" * 60)
    print("Phase 4: Training Autoencoder")
    print("=" * 60)
    autoencoder, history, threshold = train_autoencoder(X_normal, config)

    # 5. Save
    print("\n" + "=" * 60)
    print("Phase 5: Saving model")
    print("=" * 60)
    save_autoencoder(autoencoder, threshold, history, config)

    # 6. Quick test scoring
    print("\n" + "=" * 60)
    print("Phase 6: Quick test scoring")
    print("=" * 60)
    test_scores = compute_anomaly_scores(autoencoder, X_test)
    test_predictions = (test_scores > threshold).astype(int)

    from sklearn.metrics import accuracy_score, f1_score
    acc = accuracy_score(y_test_bin, test_predictions)
    f1 = f1_score(y_test_bin, test_predictions)
    print(f"  Test Accuracy (binary): {acc:.4f}")
    print(f"  Test F1 (binary): {f1:.4f}")
    print(f"  Anomalies detected: {test_predictions.sum()} / {len(test_predictions)}")
    print("\n✅ Autoencoder pipeline complete!")
