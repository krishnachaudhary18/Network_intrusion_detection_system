"""
Polaris NIDS — Data Loader Module
Loads and prepares the NSL-KDD dataset for training and evaluation.
"""

import os
import pandas as pd
import numpy as np
import yaml
from pathlib import Path


# NSL-KDD column names (41 features + label + difficulty)
NSL_KDD_COLUMNS = [
    "duration", "protocol_type", "service", "flag", "src_bytes",
    "dst_bytes", "land", "wrong_fragment", "urgent", "hot",
    "num_failed_logins", "logged_in", "num_compromised", "root_shell",
    "su_attempted", "num_root", "num_file_creations", "num_shells",
    "num_access_files", "num_outbound_cmds", "is_host_login",
    "is_guest_login", "count", "srv_count", "serror_rate",
    "srv_serror_rate", "rerror_rate", "srv_rerror_rate", "same_srv_rate",
    "diff_srv_rate", "srv_diff_host_rate", "dst_host_count",
    "dst_host_srv_count", "dst_host_same_srv_rate", "dst_host_diff_srv_rate",
    "dst_host_same_src_port_rate", "dst_host_srv_diff_host_rate",
    "dst_host_serror_rate", "dst_host_srv_serror_rate",
    "dst_host_rerror_rate", "dst_host_srv_rerror_rate",
    "label", "difficulty_level"
]


def load_config(config_path: str = None) -> dict:
    """Load training configuration from YAML file."""
    if config_path is None:
        config_path = os.path.join(
            os.path.dirname(__file__), "..", "configs", "default.yaml"
        )
    config_path = Path(config_path).resolve()
    with open(config_path, "r") as f:
        config = yaml.safe_load(f)
    return config


def load_nsl_kdd(
    train_path: str = None,
    test_path: str = None,
    config: dict = None
) -> tuple[pd.DataFrame, pd.DataFrame]:
    """
    Load the NSL-KDD dataset (KDDTrain+ and KDDTest+).

    Parameters
    ----------
    train_path : str, optional
        Path to KDDTrain+.csv. If None, uses config or default.
    test_path : str, optional
        Path to KDDTest+.csv. If None, uses config or default.
    config : dict, optional
        Training config dict. If None, loads from default.yaml.

    Returns
    -------
    tuple[pd.DataFrame, pd.DataFrame]
        (train_df, test_df) with proper column names and basic cleaning.
    """
    if config is None:
        config = load_config()

    # Resolve paths relative to training/ directory (where configs live)
    training_dir = Path(__file__).resolve().parent.parent  # training/
    if train_path is None:
        train_path = (training_dir / config["dataset"]["train_path"]).resolve()
    if test_path is None:
        test_path = (training_dir / config["dataset"]["test_path"]).resolve()

    print(f"Loading training data from: {train_path}")
    print(f"Loading test data from: {test_path}")

    # Load CSVs
    train_df = pd.read_csv(train_path, header=None, names=NSL_KDD_COLUMNS)
    test_df = pd.read_csv(test_path, header=None, names=NSL_KDD_COLUMNS)

    print(f"Training set shape: {train_df.shape}")
    print(f"Test set shape: {test_df.shape}")

    return train_df, test_df


def map_attack_categories(df: pd.DataFrame, config: dict = None) -> pd.DataFrame:
    """
    Map fine-grained NSL-KDD attack labels to 5 broad categories:
    Normal, DoS, Probe, R2L, U2R.

    Parameters
    ----------
    df : pd.DataFrame
        DataFrame with a 'label' column containing fine-grained attack names.
    config : dict, optional
        Training config with attack_mapping. If None, loads from default.yaml.

    Returns
    -------
    pd.DataFrame
        DataFrame with an added 'attack_category' column.
    """
    if config is None:
        config = load_config()

    # Build reverse mapping: fine_label → category
    attack_mapping = config["attack_mapping"]
    label_to_category = {}
    for category, labels in attack_mapping.items():
        for label in labels:
            label_to_category[label] = category

    # Apply mapping; unknown labels get mapped to 'unknown'
    df = df.copy()
    df["attack_category"] = df["label"].str.strip().str.lower().map(label_to_category)

    # Report unmapped labels
    unmapped = df[df["attack_category"].isna()]["label"].unique()
    if len(unmapped) > 0:
        print(f"⚠️  Unmapped labels (mapped to 'unknown'): {unmapped}")
        df["attack_category"] = df["attack_category"].fillna("unknown")

    # Create binary label: 0 = normal, 1 = attack
    df["is_attack"] = (df["attack_category"] != "normal").astype(int)

    return df


def get_data_summary(df: pd.DataFrame, name: str = "Dataset") -> dict:
    """
    Generate a summary of the dataset for EDA.

    Parameters
    ----------
    df : pd.DataFrame
        DataFrame with 'attack_category' and 'is_attack' columns.
    name : str
        Name of the dataset for display.

    Returns
    -------
    dict
        Summary statistics.
    """
    summary = {
        "name": name,
        "shape": df.shape,
        "num_features": df.shape[1] - 3,  # Exclude label, attack_category, is_attack
        "total_records": len(df),
        "missing_values": int(df.isnull().sum().sum()),
        "duplicates": int(df.duplicated().sum()),
        "class_distribution": df["attack_category"].value_counts().to_dict(),
        "binary_distribution": df["is_attack"].value_counts().to_dict(),
        "attack_ratio": float(df["is_attack"].mean()),
        "dtypes": df.dtypes.value_counts().to_dict(),
    }

    print(f"\n{'='*60}")
    print(f"📊 {name} Summary")
    print(f"{'='*60}")
    print(f"  Shape: {summary['shape']}")
    print(f"  Total records: {summary['total_records']}")
    print(f"  Missing values: {summary['missing_values']}")
    print(f"  Duplicates: {summary['duplicates']}")
    print(f"  Attack ratio: {summary['attack_ratio']:.2%}")
    print(f"\n  Class Distribution:")
    for category, count in summary["class_distribution"].items():
        pct = count / summary["total_records"] * 100
        print(f"    {category:>10s}: {count:>7d} ({pct:>5.1f}%)")
    print(f"{'='*60}\n")

    return summary


if __name__ == "__main__":
    # Quick test: load data and print summary
    config = load_config()
    train_df, test_df = load_nsl_kdd(config=config)

    train_df = map_attack_categories(train_df, config)
    test_df = map_attack_categories(test_df, config)

    get_data_summary(train_df, "Training Set")
    get_data_summary(test_df, "Test Set")
