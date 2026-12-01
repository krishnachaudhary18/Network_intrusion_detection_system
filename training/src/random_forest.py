"""
Polaris NIDS — Random Forest Classifier Module
Supervised classification of network traffic into attack categories.
"""

import os
import json
import numpy as np
import joblib
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score

from .data_loader import load_config, load_nsl_kdd, map_attack_categories
from .preprocessing import NIDSPreprocessor


def build_random_forest(config: dict = None) -> RandomForestClassifier:
    """
    Build a RandomForestClassifier from config hyperparameters.

    Parameters
    ----------
    config : dict, optional
        Training config. If None, loads from default.yaml.

    Returns
    -------
    RandomForestClassifier
        Untrained classifier with configured hyperparameters.
    """
    if config is None:
        config = load_config()

    rf_config = config["random_forest"]
    clf = RandomForestClassifier(
        n_estimators=rf_config["n_estimators"],
        max_depth=rf_config["max_depth"],
        min_samples_split=rf_config["min_samples_split"],
        min_samples_leaf=rf_config["min_samples_leaf"],
        max_features=rf_config["max_features"],
        random_state=rf_config["random_state"],
        n_jobs=rf_config["n_jobs"],
        class_weight=rf_config["class_weight"],
        verbose=1,
    )
    print(f"🌲 Random Forest built with {rf_config['n_estimators']} trees")
    return clf


def train_random_forest(
    X_train: np.ndarray,
    y_train: np.ndarray,
    config: dict = None,
    cv_folds: int = 5,
) -> tuple[RandomForestClassifier, dict]:
    """
    Train a Random Forest classifier with cross-validation.

    Parameters
    ----------
    X_train : np.ndarray
        Training feature matrix.
    y_train : np.ndarray
        Training labels (multi-class encoded).
    config : dict, optional
        Training config.
    cv_folds : int
        Number of cross-validation folds.

    Returns
    -------
    tuple
        (trained_model, cv_results_dict)
    """
    if config is None:
        config = load_config()

    clf = build_random_forest(config)

    # Cross-validation on training set
    print(f"\n📊 Running {cv_folds}-fold cross-validation...")
    cv_scores = cross_val_score(clf, X_train, y_train, cv=cv_folds, scoring="f1_macro", n_jobs=-1)
    cv_results = {
        "cv_folds": cv_folds,
        "cv_f1_scores": cv_scores.tolist(),
        "cv_f1_mean": float(cv_scores.mean()),
        "cv_f1_std": float(cv_scores.std()),
    }
    print(f"  CV F1 (macro): {cv_results['cv_f1_mean']:.4f} ± {cv_results['cv_f1_std']:.4f}")

    # Train on full training set
    print("\n🚀 Training on full training set...")
    clf.fit(X_train, y_train)
    print("✅ Random Forest training complete.")

    # Feature importance (top 15)
    importances = clf.feature_importances_
    top_indices = np.argsort(importances)[::-1][:15]
    print("\n📈 Top 15 feature importances:")
    for i, idx in enumerate(top_indices):
        print(f"  {i+1:>2}. Feature[{idx}]: {importances[idx]:.4f}")

    cv_results["feature_importances"] = importances.tolist()

    return clf, cv_results


def save_random_forest(
    clf: RandomForestClassifier,
    cv_results: dict,
    config: dict = None,
    output_dir: str = None,
) -> str:
    """
    Save the trained Random Forest model and CV results.

    Parameters
    ----------
    clf : RandomForestClassifier
        Trained classifier.
    cv_results : dict
        Cross-validation results.
    config : dict, optional
        Training config.
    output_dir : str, optional
        Directory to save the model.

    Returns
    -------
    str
        Path to saved model file.
    """
    if config is None:
        config = load_config()

    if output_dir is None:
        training_dir = Path(__file__).resolve().parent.parent  # training/
        output_dir = (training_dir / config["export"]["model_dir"]).resolve()
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    # Save model
    model_path = output_dir / config["export"]["rf_model_name"]
    joblib.dump(clf, model_path)
    print(f"\n💾 Random Forest model saved: {model_path}")

    # Save CV results
    results_path = output_dir.parent / "training" / "artifacts" / "rf_cv_results.json"
    results_path.parent.mkdir(parents=True, exist_ok=True)
    with open(results_path, "w") as f:
        json.dump(cv_results, f, indent=2)
    print(f"💾 CV results saved: {results_path}")

    return str(model_path)


if __name__ == "__main__":
    # End-to-end Random Forest training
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
    X_train, y_train, _ = preprocessor.transform(train_df)
    X_test, y_test, _ = preprocessor.transform(test_df)
    preprocessor.save()

    # 3. Train
    print("\n" + "=" * 60)
    print("Phase 3: Training Random Forest")
    print("=" * 60)
    clf, cv_results = train_random_forest(X_train, y_train, config)

    # 4. Save
    print("\n" + "=" * 60)
    print("Phase 4: Saving model")
    print("=" * 60)
    save_random_forest(clf, cv_results, config)

    # 5. Quick test prediction
    print("\n" + "=" * 60)
    print("Phase 5: Quick test prediction")
    print("=" * 60)
    y_pred = clf.predict(X_test)
    from sklearn.metrics import accuracy_score, f1_score
    acc = accuracy_score(y_test, y_pred)
    f1 = f1_score(y_test, y_pred, average="macro")
    print(f"  Test Accuracy: {acc:.4f}")
    print(f"  Test F1 (macro): {f1:.4f}")
    print("\n✅ Random Forest pipeline complete!")
