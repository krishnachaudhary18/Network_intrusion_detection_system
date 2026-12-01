"""
Polaris NIDS — Sample Traffic Generator
Extracts clean, labeled sample CSV files with headers from KDDTest+.csv
for manual testing via the frontend dashboard and API endpoints.
"""

import os
from pathlib import Path
import pandas as pd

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

FEATURE_COLUMNS = NSL_KDD_COLUMNS[:41]


def main():
    root = Path(__file__).resolve().parent.parent
    raw_test_file = root / "data" / "raw" / "KDDTest+.csv"
    data_dir = root / "data"
    data_dir.mkdir(parents=True, exist_ok=True)

    if not raw_test_file.exists():
        print(f"Error: {raw_test_file} not found.")
        return

    print(f"Reading {raw_test_file}...")
    df = pd.read_csv(raw_test_file, header=None, names=NSL_KDD_COLUMNS)
    print(f"Total rows in test set: {len(df)}")

    # Distinct labels
    normal_df = df[df["label"] == "normal"]
    attack_df = df[df["label"] != "normal"]

    # Sample a balanced mix: 50 normal, 50 attacks
    sample_normal = normal_df.sample(n=min(50, len(normal_df)), random_state=42)
    sample_attack = attack_df.sample(n=min(50, len(attack_df)), random_state=42)

    sample_100 = pd.concat([sample_normal, sample_attack]).sample(frac=1.0, random_state=42)

    # 1. Save 100-row sample with only feature columns (for drag-and-drop to UI)
    out_100 = data_dir / "sample_traffic.csv"
    sample_100[FEATURE_COLUMNS].to_csv(out_100, index=False)
    print(f"Saved: {out_100} ({len(sample_100)} rows with headers)")

    # 2. Save 15-row quick test sample
    out_15 = data_dir / "sample_traffic_small.csv"
    sample_15 = sample_100.head(15)
    sample_15[FEATURE_COLUMNS].to_csv(out_15, index=False)
    print(f"Saved: {out_15} (15 rows with headers)")

    # 3. Save attack-only sample
    out_attacks = data_dir / "sample_traffic_attacks.csv"
    sample_attacks = sample_attack.head(30)
    sample_attacks[FEATURE_COLUMNS].to_csv(out_attacks, index=False)
    print(f"Saved: {out_attacks} (30 attack rows with headers)")

    print("Sample generation complete!")


if __name__ == "__main__":
    main()
