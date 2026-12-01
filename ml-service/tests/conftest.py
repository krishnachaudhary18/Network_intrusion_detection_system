import sys
from pathlib import Path

# Add ml-service root to Python path
ml_service_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ml_service_dir))
