"""
Polaris NIDS — Pydantic Schemas for ML Service
Request/response models for the prediction endpoint.
"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional


class TrafficFeatureInput(BaseModel):
    """
    Input schema for a single traffic record.
    Matches the 41 NSL-KDD features + 3 categorical columns.
    """

    duration: float = Field(..., description="Length of the connection in seconds")
    protocol_type: str = Field(..., description="Protocol type (tcp, udp, icmp)")
    service: str = Field(..., description="Network service (http, ftp, smtp, etc.)")
    flag: str = Field(..., description="Connection status flag (SF, S0, REJ, etc.)")
    src_bytes: float = Field(..., description="Bytes sent from source to destination")
    dst_bytes: float = Field(..., description="Bytes sent from destination to source")
    land: float = Field(..., description="1 if source/dest host/port are the same")
    wrong_fragment: float = Field(..., description="Number of wrong fragments")
    urgent: float = Field(..., description="Number of urgent packets")
    hot: float = Field(..., description="Number of 'hot' indicators")
    num_failed_logins: float = Field(..., description="Number of failed login attempts")
    logged_in: float = Field(..., description="1 if successfully logged in")
    num_compromised: float = Field(..., description="Number of compromised conditions")
    root_shell: float = Field(..., description="1 if root shell is obtained")
    su_attempted: float = Field(..., description="1 if 'su root' attempted")
    num_root: float = Field(..., description="Number of root accesses")
    num_file_creations: float = Field(..., description="Number of file creation operations")
    num_shells: float = Field(..., description="Number of shell prompts")
    num_access_files: float = Field(..., description="Number of access control files")
    num_outbound_cmds: float = Field(..., description="Number of outbound commands")
    is_host_login: float = Field(..., description="1 if login is from host")
    is_guest_login: float = Field(..., description="1 if login is a guest login")
    count: float = Field(..., description="Connections to same host in past 2 seconds")
    srv_count: float = Field(..., description="Connections to same service in past 2 seconds")
    serror_rate: float = Field(..., description="SYN error rate")
    srv_serror_rate: float = Field(..., description="SYN error rate for service")
    rerror_rate: float = Field(..., description="REJ error rate")
    srv_rerror_rate: float = Field(..., description="REJ error rate for service")
    same_srv_rate: float = Field(..., description="Same service rate")
    diff_srv_rate: float = Field(..., description="Different service rate")
    srv_diff_host_rate: float = Field(..., description="Different host rate for service")
    dst_host_count: float = Field(..., description="Count of connections to dest host")
    dst_host_srv_count: float = Field(..., description="Count of connections to dest service")
    dst_host_same_srv_rate: float = Field(..., description="Same service rate for dest host")
    dst_host_diff_srv_rate: float = Field(..., description="Different service rate for dest host")
    dst_host_same_src_port_rate: float = Field(..., description="Same source port rate for dest host")
    dst_host_srv_diff_host_rate: float = Field(..., description="Different host rate for dest service")
    dst_host_serror_rate: float = Field(..., description="SYN error rate for dest host")
    dst_host_srv_serror_rate: float = Field(..., description="SYN error rate for dest service")
    dst_host_rerror_rate: float = Field(..., description="REJ error rate for dest host")
    dst_host_srv_rerror_rate: float = Field(..., description="REJ error rate for dest service")

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "duration": 0, "protocol_type": "tcp", "service": "http",
                "flag": "SF", "src_bytes": 181, "dst_bytes": 5450,
                "land": 0, "wrong_fragment": 0, "urgent": 0, "hot": 0,
                "num_failed_logins": 0, "logged_in": 1, "num_compromised": 0,
                "root_shell": 0, "su_attempted": 0, "num_root": 0,
                "num_file_creations": 0, "num_shells": 0, "num_access_files": 0,
                "num_outbound_cmds": 0, "is_host_login": 0, "is_guest_login": 0,
                "count": 8, "srv_count": 8, "serror_rate": 0.0,
                "srv_serror_rate": 0.0, "rerror_rate": 0.0, "srv_rerror_rate": 0.0,
                "same_srv_rate": 1.0, "diff_srv_rate": 0.0, "srv_diff_host_rate": 0.0,
                "dst_host_count": 9, "dst_host_srv_count": 9,
                "dst_host_same_srv_rate": 1.0, "dst_host_diff_srv_rate": 0.0,
                "dst_host_same_src_port_rate": 0.11, "dst_host_srv_diff_host_rate": 0.0,
                "dst_host_serror_rate": 0.0, "dst_host_srv_serror_rate": 0.0,
                "dst_host_rerror_rate": 0.0, "dst_host_srv_rerror_rate": 0.0,
            }
        }
    )


class PredictionResult(BaseModel):
    """Response schema for a single traffic record prediction."""

    # Random Forest results
    rf_prediction: str = Field(..., description="RF predicted attack category")
    rf_confidence: float = Field(..., description="RF prediction confidence (max probability)")
    rf_probabilities: dict[str, float] = Field(
        ..., description="RF class probabilities"
    )

    # Autoencoder results
    ae_rmse: float = Field(..., description="Autoencoder reconstruction error (RMSE)")
    ae_is_anomaly: bool = Field(..., description="Whether AE flags this as anomalous")
    ae_threshold: float = Field(..., description="AE anomaly threshold used")

    # Combined verdict
    combined_verdict: str = Field(
        ...,
        description="Combined verdict: NORMAL, ATTACK, or SUSPICIOUS",
    )
    severity: str = Field(
        ...,
        description="Severity level: LOW, MEDIUM, HIGH, CRITICAL",
    )


class PredictionRequest(BaseModel):
    """Request schema for batch prediction."""

    records: list[TrafficFeatureInput] = Field(
        ..., description="List of traffic records to classify", min_length=1
    )


class PredictionResponse(BaseModel):
    """Response schema for batch prediction."""

    predictions: list[PredictionResult] = Field(
        ..., description="Prediction results for each record"
    )
    total_records: int = Field(..., description="Total records processed")
    attack_count: int = Field(..., description="Number of detected attacks")
    normal_count: int = Field(..., description="Number of normal records")
    suspicious_count: int = Field(..., description="Number of suspicious records")


class HealthResponse(BaseModel):
    """Health check response."""

    status: str = "healthy"
    models_loaded: bool = False
    rf_model: str = "not loaded"
    ae_model: str = "not loaded"
    version: str = "1.0.0"
