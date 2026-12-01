"""
Polaris NIDS — Model Evaluation Module
Comprehensive evaluation metrics and visualization for both RF and AE models.
"""

import os
import json
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")  # Non-interactive backend for server/CI
import matplotlib.pyplot as plt
import seaborn as sns
from pathlib import Path
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report,
    roc_curve,
    auc,
    roc_auc_score,
)

from .data_loader import load_config


def evaluate_random_forest(
    clf,
    X_test: np.ndarray,
    y_test: np.ndarray,
    label_encoder,
    config: dict = None,
    output_dir: str = None,
) -> dict:
    """
    Evaluate the Random Forest classifier on test data.

    Parameters
    ----------
    clf : RandomForestClassifier
        Trained classifier.
    X_test : np.ndarray
        Test feature matrix.
    y_test : np.ndarray
        Test labels (multi-class encoded).
    label_encoder : LabelEncoder
        Fitted label encoder for class names.
    config : dict, optional
        Training config.
    output_dir : str, optional
        Directory to save evaluation artifacts.

    Returns
    -------
    dict
        Evaluation metrics.
    """
    if config is None:
        config = load_config()

    if output_dir is None:
        base_dir = Path(__file__).resolve().parent.parent
        output_dir = base_dir / "artifacts"
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    class_names = list(label_encoder.classes_)
    y_pred = clf.predict(X_test)
    y_proba = clf.predict_proba(X_test)

    # Core metrics
    metrics = {
        "model": "Random Forest",
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "precision_macro": float(precision_score(y_test, y_pred, average="macro", zero_division=0)),
        "recall_macro": float(recall_score(y_test, y_pred, average="macro", zero_division=0)),
        "f1_macro": float(f1_score(y_test, y_pred, average="macro", zero_division=0)),
        "precision_weighted": float(precision_score(y_test, y_pred, average="weighted", zero_division=0)),
        "recall_weighted": float(recall_score(y_test, y_pred, average="weighted", zero_division=0)),
        "f1_weighted": float(f1_score(y_test, y_pred, average="weighted", zero_division=0)),
    }

    # Per-class metrics
    report = classification_report(y_test, y_pred, target_names=class_names, output_dict=True, zero_division=0)
    metrics["per_class"] = {
        name: {
            "precision": float(report[name]["precision"]),
            "recall": float(report[name]["recall"]),
            "f1_score": float(report[name]["f1-score"]),
            "support": int(report[name]["support"]),
        }
        for name in class_names
    }

    # ROC-AUC (One-vs-Rest)
    try:
        roc_auc = roc_auc_score(y_test, y_proba, multi_class="ovr", average="macro")
        metrics["roc_auc_macro"] = float(roc_auc)
    except ValueError as e:
        print(f"  ⚠️ ROC-AUC computation skipped: {e}")
        metrics["roc_auc_macro"] = None

    # Confusion matrix
    cm = confusion_matrix(y_test, y_pred)
    metrics["confusion_matrix"] = cm.tolist()

    # Print results
    print("\n" + "=" * 60)
    print("🌲 Random Forest Evaluation Results")
    print("=" * 60)
    print(f"  Accuracy:         {metrics['accuracy']:.4f}")
    print(f"  F1 (macro):       {metrics['f1_macro']:.4f}")
    print(f"  F1 (weighted):    {metrics['f1_weighted']:.4f}")
    print(f"  ROC-AUC (macro):  {metrics.get('roc_auc_macro', 'N/A')}")
    print(f"\n{classification_report(y_test, y_pred, target_names=class_names, zero_division=0)}")

    # --- Generate plots ---

    # 1. Confusion Matrix Heatmap
    fig, ax = plt.subplots(figsize=(10, 8))
    sns.heatmap(
        cm, annot=True, fmt="d", cmap="Blues",
        xticklabels=class_names, yticklabels=class_names,
        ax=ax, cbar_kws={"label": "Count"}
    )
    ax.set_xlabel("Predicted Label", fontsize=12)
    ax.set_ylabel("True Label", fontsize=12)
    ax.set_title("Random Forest — Confusion Matrix", fontsize=14, fontweight="bold")
    plt.tight_layout()
    cm_path = output_dir / "rf_confusion_matrix.png"
    fig.savefig(cm_path, dpi=150)
    plt.close(fig)
    print(f"  📊 Confusion matrix saved: {cm_path}")

    # 2. ROC Curves (One-vs-Rest)
    fig, ax = plt.subplots(figsize=(10, 8))
    for i, class_name in enumerate(class_names):
        y_binary = (y_test == i).astype(int)
        if y_binary.sum() == 0:
            continue
        fpr, tpr, _ = roc_curve(y_binary, y_proba[:, i])
        roc_auc_val = auc(fpr, tpr)
        ax.plot(fpr, tpr, linewidth=2, label=f"{class_name} (AUC={roc_auc_val:.3f})")

    ax.plot([0, 1], [0, 1], "k--", linewidth=1, label="Random")
    ax.set_xlabel("False Positive Rate", fontsize=12)
    ax.set_ylabel("True Positive Rate", fontsize=12)
    ax.set_title("Random Forest — ROC Curves (One-vs-Rest)", fontsize=14, fontweight="bold")
    ax.legend(loc="lower right", fontsize=10)
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    roc_path = output_dir / "rf_roc_curves.png"
    fig.savefig(roc_path, dpi=150)
    plt.close(fig)
    print(f"  📊 ROC curves saved: {roc_path}")

    # 3. Per-class F1 bar chart
    fig, ax = plt.subplots(figsize=(10, 6))
    f1_scores = [metrics["per_class"][cn]["f1_score"] for cn in class_names]
    colors = sns.color_palette("viridis", len(class_names))
    bars = ax.bar(class_names, f1_scores, color=colors, edgecolor="white", linewidth=0.5)
    for bar, score in zip(bars, f1_scores):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.01,
                f"{score:.3f}", ha="center", va="bottom", fontsize=11, fontweight="bold")
    ax.set_xlabel("Attack Category", fontsize=12)
    ax.set_ylabel("F1 Score", fontsize=12)
    ax.set_title("Random Forest — Per-Class F1 Scores", fontsize=14, fontweight="bold")
    ax.set_ylim(0, 1.1)
    ax.grid(axis="y", alpha=0.3)
    plt.tight_layout()
    f1_path = output_dir / "rf_per_class_f1.png"
    fig.savefig(f1_path, dpi=150)
    plt.close(fig)
    print(f"  📊 Per-class F1 chart saved: {f1_path}")

    # Save metrics JSON
    metrics_path = output_dir / "rf_evaluation_metrics.json"
    with open(metrics_path, "w") as f:
        json.dump(metrics, f, indent=2)
    print(f"  💾 Metrics JSON saved: {metrics_path}")

    return metrics


def evaluate_autoencoder(
    autoencoder,
    X_test: np.ndarray,
    y_test_binary: np.ndarray,
    threshold: float,
    config: dict = None,
    output_dir: str = None,
) -> dict:
    """
    Evaluate the Autoencoder anomaly detector on test data.

    Parameters
    ----------
    autoencoder : keras.Model
        Trained autoencoder.
    X_test : np.ndarray
        Test feature matrix.
    y_test_binary : np.ndarray
        Binary test labels (0=normal, 1=attack).
    threshold : float
        Anomaly detection threshold (RMSE).
    config : dict, optional
        Training config.
    output_dir : str, optional
        Directory to save evaluation artifacts.

    Returns
    -------
    dict
        Evaluation metrics.
    """
    if config is None:
        config = load_config()

    if output_dir is None:
        base_dir = Path(__file__).resolve().parent.parent
        output_dir = base_dir / "artifacts"
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    # Compute reconstruction errors
    reconstructions = autoencoder.predict(X_test, verbose=0)
    rmse_scores = np.sqrt(np.mean((X_test - reconstructions) ** 2, axis=1))
    y_pred = (rmse_scores > threshold).astype(int)

    # Metrics
    tn = int(np.sum((y_pred == 0) & (y_test_binary == 0)))
    fp = int(np.sum((y_pred == 1) & (y_test_binary == 0)))
    fn = int(np.sum((y_pred == 0) & (y_test_binary == 1)))
    tp = int(np.sum((y_pred == 1) & (y_test_binary == 1)))

    metrics = {
        "model": "Autoencoder",
        "threshold": float(threshold),
        "accuracy": float(accuracy_score(y_test_binary, y_pred)),
        "precision": float(precision_score(y_test_binary, y_pred, zero_division=0)),
        "recall": float(recall_score(y_test_binary, y_pred, zero_division=0)),
        "f1_score": float(f1_score(y_test_binary, y_pred, zero_division=0)),
        "detection_rate": float(tp / (tp + fn)) if (tp + fn) > 0 else 0.0,  # TPR
        "false_alarm_rate": float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0,  # FPR
        "rmse_stats": {
            "mean": float(rmse_scores.mean()),
            "std": float(rmse_scores.std()),
            "min": float(rmse_scores.min()),
            "max": float(rmse_scores.max()),
            "median": float(np.median(rmse_scores)),
        },
        "confusion_matrix": {
            "tn": tn, "fp": fp, "fn": fn, "tp": tp
        },
    }

    # ROC-AUC
    try:
        metrics["roc_auc"] = float(roc_auc_score(y_test_binary, rmse_scores))
    except ValueError:
        metrics["roc_auc"] = None

    # Print results
    print("\n" + "=" * 60)
    print("🧠 Autoencoder Evaluation Results")
    print("=" * 60)
    print(f"  Threshold:       {metrics['threshold']:.6f}")
    print(f"  Accuracy:        {metrics['accuracy']:.4f}")
    print(f"  Precision:       {metrics['precision']:.4f}")
    print(f"  Recall:          {metrics['recall']:.4f}")
    print(f"  F1 Score:        {metrics['f1_score']:.4f}")
    print(f"  Detection Rate:  {metrics['detection_rate']:.4f}")
    print(f"  False Alarm:     {metrics['false_alarm_rate']:.4f}")
    print(f"  ROC-AUC:         {metrics.get('roc_auc', 'N/A')}")
    print(f"  TP={tp} FP={fp} FN={fn} TN={tn}")

    # --- Generate plots ---

    # 1. RMSE Distribution Histogram
    fig, ax = plt.subplots(figsize=(12, 6))
    normal_scores = rmse_scores[y_test_binary == 0]
    attack_scores = rmse_scores[y_test_binary == 1]
    ax.hist(normal_scores, bins=100, alpha=0.6, label=f"Normal (n={len(normal_scores)})",
            color="#2196F3", density=True)
    ax.hist(attack_scores, bins=100, alpha=0.6, label=f"Attack (n={len(attack_scores)})",
            color="#F44336", density=True)
    ax.axvline(threshold, color="#FF9800", linewidth=2, linestyle="--",
               label=f"Threshold ({threshold:.4f})")
    ax.set_xlabel("Reconstruction Error (RMSE)", fontsize=12)
    ax.set_ylabel("Density", fontsize=12)
    ax.set_title("Autoencoder — RMSE Distribution", fontsize=14, fontweight="bold")
    ax.legend(fontsize=11)
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    hist_path = output_dir / "ae_rmse_distribution.png"
    fig.savefig(hist_path, dpi=150)
    plt.close(fig)
    print(f"  📊 RMSE distribution saved: {hist_path}")

    # 2. ROC Curve
    fig, ax = plt.subplots(figsize=(8, 8))
    fpr, tpr, thresholds = roc_curve(y_test_binary, rmse_scores)
    roc_auc_val = auc(fpr, tpr)
    ax.plot(fpr, tpr, color="#4CAF50", linewidth=2, label=f"AE ROC (AUC={roc_auc_val:.3f})")
    ax.plot([0, 1], [0, 1], "k--", linewidth=1, label="Random")
    # Mark the operating point (current threshold)
    operating_fpr = metrics["false_alarm_rate"]
    operating_tpr = metrics["detection_rate"]
    ax.scatter([operating_fpr], [operating_tpr], color="#FF5722", s=100, zorder=5,
               label=f"Operating Point (FPR={operating_fpr:.3f}, TPR={operating_tpr:.3f})")
    ax.set_xlabel("False Positive Rate", fontsize=12)
    ax.set_ylabel("True Positive Rate (Detection Rate)", fontsize=12)
    ax.set_title("Autoencoder — ROC Curve", fontsize=14, fontweight="bold")
    ax.legend(loc="lower right", fontsize=10)
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    roc_path = output_dir / "ae_roc_curve.png"
    fig.savefig(roc_path, dpi=150)
    plt.close(fig)
    print(f"  📊 ROC curve saved: {roc_path}")

    # 3. Binary Confusion Matrix
    fig, ax = plt.subplots(figsize=(6, 5))
    cm = np.array([[tn, fp], [fn, tp]])
    sns.heatmap(
        cm, annot=True, fmt="d", cmap="Oranges",
        xticklabels=["Normal", "Attack"], yticklabels=["Normal", "Attack"],
        ax=ax, cbar_kws={"label": "Count"}
    )
    ax.set_xlabel("Predicted", fontsize=12)
    ax.set_ylabel("Actual", fontsize=12)
    ax.set_title("Autoencoder — Binary Confusion Matrix", fontsize=14, fontweight="bold")
    plt.tight_layout()
    cm_path = output_dir / "ae_confusion_matrix.png"
    fig.savefig(cm_path, dpi=150)
    plt.close(fig)
    print(f"  📊 Confusion matrix saved: {cm_path}")

    # Save metrics JSON
    metrics_path = output_dir / "ae_evaluation_metrics.json"
    with open(metrics_path, "w") as f:
        json.dump(metrics, f, indent=2)
    print(f"  💾 Metrics JSON saved: {metrics_path}")

    return metrics


def generate_comparison_report(
    rf_metrics: dict,
    ae_metrics: dict,
    output_dir: str = None,
) -> dict:
    """
    Generate a side-by-side comparison of RF vs AE performance.

    Parameters
    ----------
    rf_metrics : dict
        Random Forest evaluation metrics.
    ae_metrics : dict
        Autoencoder evaluation metrics.
    output_dir : str, optional
        Directory to save the comparison report.

    Returns
    -------
    dict
        Combined comparison metrics.
    """
    if output_dir is None:
        base_dir = Path(__file__).resolve().parent.parent
        output_dir = base_dir / "artifacts"
    output_dir = Path(output_dir)

    comparison = {
        "random_forest": rf_metrics,
        "autoencoder": ae_metrics,
        "summary": {
            "rf_accuracy": rf_metrics["accuracy"],
            "rf_f1_macro": rf_metrics["f1_macro"],
            "rf_roc_auc": rf_metrics.get("roc_auc_macro"),
            "ae_accuracy": ae_metrics["accuracy"],
            "ae_f1": ae_metrics["f1_score"],
            "ae_detection_rate": ae_metrics["detection_rate"],
            "ae_false_alarm_rate": ae_metrics["false_alarm_rate"],
            "ae_roc_auc": ae_metrics.get("roc_auc"),
        },
    }

    # Side-by-side comparison chart
    fig, axes = plt.subplots(1, 2, figsize=(16, 6))

    # RF metrics
    rf_metric_names = ["Accuracy", "Precision\n(macro)", "Recall\n(macro)", "F1\n(macro)"]
    rf_values = [
        rf_metrics["accuracy"], rf_metrics["precision_macro"],
        rf_metrics["recall_macro"], rf_metrics["f1_macro"]
    ]
    bars1 = axes[0].bar(rf_metric_names, rf_values, color=["#2196F3", "#4CAF50", "#FF9800", "#9C27B0"],
                        edgecolor="white", linewidth=0.5)
    for bar, val in zip(bars1, rf_values):
        axes[0].text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.01,
                     f"{val:.3f}", ha="center", va="bottom", fontsize=11, fontweight="bold")
    axes[0].set_ylim(0, 1.15)
    axes[0].set_title("Random Forest", fontsize=14, fontweight="bold")
    axes[0].grid(axis="y", alpha=0.3)

    # AE metrics
    ae_metric_names = ["Accuracy", "Precision", "Detection\nRate", "F1 Score"]
    ae_values = [
        ae_metrics["accuracy"], ae_metrics["precision"],
        ae_metrics["detection_rate"], ae_metrics["f1_score"]
    ]
    bars2 = axes[1].bar(ae_metric_names, ae_values, color=["#2196F3", "#4CAF50", "#FF9800", "#9C27B0"],
                        edgecolor="white", linewidth=0.5)
    for bar, val in zip(bars2, ae_values):
        axes[1].text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.01,
                     f"{val:.3f}", ha="center", va="bottom", fontsize=11, fontweight="bold")
    axes[1].set_ylim(0, 1.15)
    axes[1].set_title("Autoencoder", fontsize=14, fontweight="bold")
    axes[1].grid(axis="y", alpha=0.3)

    fig.suptitle("Model Comparison — RF vs Autoencoder", fontsize=16, fontweight="bold", y=1.02)
    plt.tight_layout()
    comp_path = output_dir / "model_comparison.png"
    fig.savefig(comp_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    print(f"\n📊 Comparison chart saved: {comp_path}")

    # Save comparison JSON
    comp_json_path = output_dir / "model_comparison.json"
    with open(comp_json_path, "w") as f:
        json.dump(comparison, f, indent=2)
    print(f"💾 Comparison report saved: {comp_json_path}")

    return comparison


if __name__ == "__main__":
    import joblib

    config = load_config()

    # Load data
    from .data_loader import load_nsl_kdd, map_attack_categories
    from .preprocessing import NIDSPreprocessor
    from .autoencoder import compute_anomaly_scores

    train_df, test_df = load_nsl_kdd(config=config)
    train_df = map_attack_categories(train_df, config)
    test_df = map_attack_categories(test_df, config)

    # Preprocess
    preprocessor = NIDSPreprocessor(config)
    preprocessor.fit(train_df)
    X_train, y_train_multi, y_train_bin = preprocessor.transform(train_df)
    X_test, y_test_multi, y_test_bin = preprocessor.transform(test_df)

    # Load trained models
    training_dir = Path(__file__).resolve().parent.parent  # training/
    model_dir = (training_dir / config["export"]["model_dir"]).resolve()

    rf_model = joblib.load(model_dir / config["export"]["rf_model_name"])

    import tensorflow as tf
    ae_model = tf.keras.models.load_model(
        model_dir / config["export"]["ae_model_name"], compile=False
    )
    ae_model.compile(optimizer="adam", loss="mse", metrics=["mae"])

    with open(model_dir / config["export"]["ae_threshold_name"]) as f:
        ae_threshold = json.load(f)["threshold"]

    # Evaluate
    rf_metrics = evaluate_random_forest(
        rf_model, X_test, y_test_multi, preprocessor.label_encoder, config
    )
    ae_metrics = evaluate_autoencoder(
        ae_model, X_test, y_test_bin, ae_threshold, config
    )

    # Compare
    generate_comparison_report(rf_metrics, ae_metrics)
    print("\n✅ Full evaluation pipeline complete!")
