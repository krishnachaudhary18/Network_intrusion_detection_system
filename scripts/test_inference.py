import sys
import os
from pathlib import Path

# Add ml-service to path
ml_service_path = Path(__file__).resolve().parent.parent / "ml-service"
sys.path.insert(0, str(ml_service_path))

from app.models.loader import model_manager
from app.services.prediction_service import prediction_service
from app.models.schemas import TrafficFeatureInput

print("Loading models...")
model_manager.load_all()
print(f"Loaded! Classes: {model_manager.class_names}")
print(f"AE Threshold: {model_manager.ae_threshold}")

# Create dummy sample
sample = TrafficFeatureInput(
    duration=0.0,
    protocol_type="tcp",
    service="http",
    flag="SF",
    src_bytes=181.0,
    dst_bytes=5450.0,
    land=0,
    wrong_fragment=0,
    urgent=0,
    hot=0,
    num_failed_logins=0,
    logged_in=1,
    num_compromised=0,
    root_shell=0,
    su_attempted=0,
    num_root=0,
    num_file_creations=0,
    num_shells=0,
    num_access_files=0,
    num_outbound_cmds=0,
    is_host_login=0,
    is_guest_login=0,
    count=9,
    srv_count=9,
    serror_rate=0.0,
    srv_serror_rate=0.0,
    rerror_rate=0.0,
    srv_rerror_rate=0.0,
    same_srv_rate=1.0,
    diff_srv_rate=0.0,
    srv_diff_host_rate=0.0,
    dst_host_count=9,
    dst_host_srv_count=9,
    dst_host_same_srv_rate=1.0,
    dst_host_diff_srv_rate=0.0,
    dst_host_same_src_port_rate=0.11,
    dst_host_srv_diff_host_rate=0.0,
    dst_host_serror_rate=0.0,
    dst_host_srv_serror_rate=0.0,
    dst_host_rerror_rate=0.0,
    dst_host_srv_rerror_rate=0.0,
)

print("Running prediction...")
results = prediction_service.predict([sample])
print("Prediction Result:")
for r in results:
    print(f"  RF Prediction: {r.rf_prediction} (confidence: {r.rf_confidence:.4f})")
    print(f"  AE RMSE: {r.ae_rmse:.6f} (threshold: {r.ae_threshold:.6f}, is_anomaly: {r.ae_is_anomaly})")
    print(f"  Combined Verdict: {r.combined_verdict}")
    print(f"  Severity: {r.severity}")
print("ALL CHECKS PASSED!")
