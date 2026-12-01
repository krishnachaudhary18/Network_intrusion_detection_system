"""
Polaris NIDS — FastAPI ML Service
Application factory with lifespan model loading and CORS middleware.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import settings
from .models.loader import model_manager
from .routes.predict import router as predict_router

# Configure logging
logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load ML models on startup, clean up on shutdown."""
    logger.info("=" * 60)
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    logger.info("=" * 60)

    try:
        model_manager.load_all()
        logger.info("All models loaded — service is ready for predictions.")
    except Exception as e:
        logger.error(f"Failed to load models: {e}", exc_info=True)
        logger.warning("Service started WITHOUT models. /predict will return 503.")

    yield

    logger.info("Shutting down ML service...")


def create_app() -> FastAPI:
    """Create and configure the FastAPI application."""
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Polaris NIDS ML Inference Service — Dual-model prediction "
            "(Random Forest + Autoencoder) for network intrusion detection."
        ),
        lifespan=lifespan,
    )

    # CORS — allow backend (Express) to call this service
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Mount routes
    app.include_router(predict_router, tags=["Prediction"])

    return app


# Application instance (used by uvicorn)
app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
    )
