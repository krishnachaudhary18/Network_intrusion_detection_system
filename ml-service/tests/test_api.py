import pytest
from fastapi.testclient import TestClient
from app.main import create_app
from app.models.loader import model_manager

@pytest.fixture(scope="module")
def client():
    # Ensure models are loaded
    model_manager.load_all()
    app = create_app()
    with TestClient(app) as c:
        yield c

def test_health_endpoint(client):
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["models_loaded"] is True
    assert data["rf_model"] == "loaded"
    assert data["ae_model"] == "loaded"

def test_predict_endpoint(client):
    payload = {
        "records": [
            {
                "duration": 0.0,
                "protocol_type": "tcp",
                "service": "http",
                "flag": "SF",
                "src_bytes": 181.0,
                "dst_bytes": 5450.0,
                "land": 0,
                "wrong_fragment": 0,
                "urgent": 0,
                "hot": 0,
                "num_failed_logins": 0,
                "logged_in": 1,
                "num_compromised": 0,
                "root_shell": 0,
                "su_attempted": 0,
                "num_root": 0,
                "num_file_creations": 0,
                "num_shells": 0,
                "num_access_files": 0,
                "num_outbound_cmds": 0,
                "is_host_login": 0,
                "is_guest_login": 0,
                "count": 9,
                "srv_count": 9,
                "serror_rate": 0.0,
                "srv_serror_rate": 0.0,
                "rerror_rate": 0.0,
                "srv_rerror_rate": 0.0,
                "same_srv_rate": 1.0,
                "diff_srv_rate": 0.0,
                "srv_diff_host_rate": 0.0,
                "dst_host_count": 9,
                "dst_host_srv_count": 9,
                "dst_host_same_srv_rate": 1.0,
                "dst_host_diff_srv_rate": 0.0,
                "dst_host_same_src_port_rate": 0.11,
                "dst_host_srv_diff_host_rate": 0.0,
                "dst_host_serror_rate": 0.0,
                "dst_host_srv_serror_rate": 0.0,
                "dst_host_rerror_rate": 0.0,
                "dst_host_srv_rerror_rate": 0.0
            }
        ]
    }
    response = client.post("/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["total_records"] == 1
    assert "predictions" in data
    pred = data["predictions"][0]
    assert "rf_prediction" in pred
    assert "ae_rmse" in pred
    assert "combined_verdict" in pred
    assert pred["combined_verdict"] in ["NORMAL", "ATTACK", "SUSPICIOUS"]
