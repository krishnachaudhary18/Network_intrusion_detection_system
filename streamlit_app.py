"""
Polaris NIDS — Streamlit Dashboard
Dual-model Network Intrusion Detection System (Random Forest + Autoencoder).
Designed for single-platform deployment on Streamlit Community Cloud.
"""

import sys
from pathlib import Path

import pandas as pd
import streamlit as st

# Add ml-service to Python path so we reuse the exact production inference pipeline
ROOT = Path(__file__).resolve().parent
ML_SERVICE_DIR = ROOT / "ml-service"
if str(ML_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(ML_SERVICE_DIR))

from app.core.config import settings
from app.models.loader import model_manager
from app.models.schemas import TrafficFeatureInput
from app.services.prediction_service import prediction_service

st.set_page_config(
    page_title="Polaris NIDS — Network Intrusion Detection",
    page_icon="🛡️",
    layout="wide",
)


@st.cache_resource(show_spinner="Loading Random Forest & Autoencoder models...")
def load_models():
    """Load and cache all ML models and preprocessing artifacts once."""
    if not model_manager.is_loaded:
        model_manager.load_all()
    return model_manager


SAMPLE_NORMAL = {
    "duration": 0.0, "protocol_type": "tcp", "service": "http", "flag": "SF",
    "src_bytes": 181.0, "dst_bytes": 5450.0, "land": 0.0, "wrong_fragment": 0.0,
    "urgent": 0.0, "hot": 0.0, "num_failed_logins": 0.0, "logged_in": 1.0,
    "num_compromised": 0.0, "root_shell": 0.0, "su_attempted": 0.0, "num_root": 0.0,
    "num_file_creations": 0.0, "num_shells": 0.0, "num_access_files": 0.0,
    "num_outbound_cmds": 0.0, "is_host_login": 0.0, "is_guest_login": 0.0,
    "count": 8.0, "srv_count": 8.0, "serror_rate": 0.0, "srv_serror_rate": 0.0,
    "rerror_rate": 0.0, "srv_rerror_rate": 0.0, "same_srv_rate": 1.0,
    "diff_srv_rate": 0.0, "srv_diff_host_rate": 0.0, "dst_host_count": 9.0,
    "dst_host_srv_count": 9.0, "dst_host_same_srv_rate": 1.0,
    "dst_host_diff_srv_rate": 0.0, "dst_host_same_src_port_rate": 0.11,
    "dst_host_srv_diff_host_rate": 0.0, "dst_host_serror_rate": 0.0,
    "dst_host_srv_serror_rate": 0.0, "dst_host_rerror_rate": 0.0,
    "dst_host_srv_rerror_rate": 0.0,
}

SAMPLE_DOS_ATTACK = {
    **SAMPLE_NORMAL,
    "service": "private", "flag": "S0", "src_bytes": 0.0, "dst_bytes": 0.0,
    "logged_in": 0.0, "count": 123.0, "srv_count": 6.0, "serror_rate": 1.0,
    "srv_serror_rate": 1.0, "same_srv_rate": 0.05, "diff_srv_rate": 0.07,
    "dst_host_count": 255.0, "dst_host_srv_count": 26.0,
    "dst_host_same_srv_rate": 0.1, "dst_host_diff_srv_rate": 0.05,
    "dst_host_same_src_port_rate": 0.0, "dst_host_serror_rate": 1.0,
    "dst_host_srv_serror_rate": 1.0,
}

FEATURE_COLUMNS = list(TrafficFeatureInput.model_fields.keys())


def verdict_badge(verdict: str) -> str:
    if verdict == "ATTACK":
        return "🚨 ATTACK"
    if verdict == "SUSPICIOUS":
        return "⚠️ SUSPICIOUS"
    return "✅ NORMAL"


st.title("🛡️ Polaris NIDS — Network Intrusion Detection")
st.caption("Dual-model NSL-KDD inference: Random Forest classifier + Autoencoder anomaly detector")

try:
    mm = load_models()
except Exception as exc:
    st.error(f"Failed to load models from `{settings.model_dir}`: {exc}")
    st.stop()

with st.sidebar:
    st.header("Model Status")
    st.success("Models loaded and ready")
    st.metric("RF Classes", len(mm.class_names))
    st.metric("AE RMSE Threshold", f"{mm.ae_threshold:.4f}")
    st.write("**Supported classes:**", ", ".join(mm.class_names))
    st.divider()
    st.markdown(
        "**Verdict Rules (ADR-001)**\n"
        "- `NORMAL`: RF = normal & AE < threshold\n"
        "- `SUSPICIOUS`: RF = normal & AE >= threshold\n"
        "- `ATTACK`: RF predicts an attack class"
    )

tab_single, tab_batch = st.tabs(["Single Record Analysis", "Batch CSV Analysis"])

with tab_single:
    st.subheader("Analyze a Single Network Flow")
    preset = st.radio(
        "Load preset values",
        ["Normal HTTP Traffic", "SYN Flood (DoS) Traffic"],
        horizontal=True,
    )
    defaults = SAMPLE_NORMAL if preset == "Normal HTTP Traffic" else SAMPLE_DOS_ATTACK

    with st.form("single_flow_form"):
        c1, c2, c3 = st.columns(3)
        record = {}
        with c1:
            record["protocol_type"] = st.selectbox(
                "protocol_type", ["tcp", "udp", "icmp"],
                index=["tcp", "udp", "icmp"].index(defaults["protocol_type"]),
                key=f"f_{preset}_protocol_type",
            )
            record["service"] = st.text_input(
                "service", value=defaults["service"], key=f"f_{preset}_service"
            )
            record["flag"] = st.text_input(
                "flag", value=defaults["flag"], key=f"f_{preset}_flag"
            )
            for col in ["duration", "src_bytes", "dst_bytes", "logged_in", "count", "srv_count"]:
                record[col] = st.number_input(
                    col, value=float(defaults[col]), step=1.0, key=f"f_{preset}_{col}"
                )
        remaining = [c for c in FEATURE_COLUMNS if c not in record]
        mid = len(remaining) // 2
        with c2:
            for col in remaining[:mid]:
                record[col] = st.number_input(
                    col, value=float(defaults[col]), step=0.01, key=f"f_{preset}_{col}"
                )
        with c3:
            for col in remaining[mid:]:
                record[col] = st.number_input(
                    col, value=float(defaults[col]), step=0.01, key=f"f_{preset}_{col}"
                )

        submitted = st.form_submit_button("Run Dual-Model Detection", type="primary")

    if submitted:
        item = TrafficFeatureInput(**record)
        res = prediction_service.predict([item])[0]

        m1, m2, m3, m4 = st.columns(4)
        m1.metric("Combined Verdict", verdict_badge(res.combined_verdict))
        m2.metric("Severity", res.severity)
        m3.metric("RF Prediction", res.rf_prediction, f"{res.rf_confidence:.1%} confidence")
        m4.metric(
            "AE Reconstruction Error",
            f"{res.ae_rmse:.4f}",
            f"Threshold: {res.ae_threshold:.4f}",
        )

        st.subheader("Random Forest Class Probabilities")
        prob_df = pd.DataFrame(
            [{"Class": k, "Probability": v} for k, v in res.rf_probabilities.items()]
        ).sort_values("Probability", ascending=False)
        st.bar_chart(prob_df.set_index("Class"))

with tab_batch:
    st.subheader("Batch CSV Traffic Analysis")
    st.write("Upload a CSV containing the 41 NSL-KDD feature columns (extra columns like labels are ignored).")

    uploaded = st.file_uploader("Upload traffic CSV", type=["csv"])
    if uploaded is not None:
        df = pd.read_csv(uploaded)
        missing = [c for c in FEATURE_COLUMNS if c not in df.columns]
        if missing:
            st.error(f"Missing required columns: {', '.join(missing)}")
        else:
            max_rows = st.slider("Max rows to analyze", 10, min(len(df), 5000), min(len(df), 500))
            subset = df[FEATURE_COLUMNS].head(max_rows).copy()

            with st.spinner(f"Analyzing {len(subset)} records..."):
                records = [TrafficFeatureInput(**row) for row in subset.to_dict(orient="records")]
                preds = prediction_service.predict(records)

            out = subset.copy()
            out.insert(0, "verdict", [p.combined_verdict for p in preds])
            out.insert(1, "severity", [p.severity for p in preds])
            out.insert(2, "rf_prediction", [p.rf_prediction for p in preds])
            out.insert(3, "rf_confidence", [round(p.rf_confidence, 4) for p in preds])
            out.insert(4, "ae_rmse", [round(p.ae_rmse, 4) for p in preds])
            out.insert(5, "ae_is_anomaly", [p.ae_is_anomaly for p in preds])

            n_attack = sum(1 for p in preds if p.combined_verdict == "ATTACK")
            n_susp = sum(1 for p in preds if p.combined_verdict == "SUSPICIOUS")
            n_norm = sum(1 for p in preds if p.combined_verdict == "NORMAL")

            k1, k2, k3, k4 = st.columns(4)
            k1.metric("Total Analyzed", len(preds))
            k2.metric("Attacks", n_attack)
            k3.metric("Suspicious", n_susp)
            k4.metric("Normal", n_norm)

            st.dataframe(out, use_container_width=True)
            st.download_button(
                "Download Predictions CSV",
                data=out.to_csv(index=False).encode("utf-8"),
                file_name="polaris_nids_predictions.csv",
                mime="text/csv",
            )
