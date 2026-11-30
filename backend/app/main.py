import os
os.environ["DISABLE_SQLALCHEMY_CEXT"] = "1"
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from backend.app.database import engine, Base, SessionLocal
from backend.app.ml.model_service import ml_service
from backend.app.seed_data import seed_consultations

from backend.app.routes.health import router as health_router
from backend.app.routes.symptoms_conditions import router as taxonomy_router
from backend.app.routes.predict import router as predict_router
from backend.app.routes.chat import router as chat_router
from backend.app.routes.dashboard import router as dashboard_router
from backend.app.routes.analytics import router as analytics_router
from backend.app.routes.consultations import router as consultations_router

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("healthcare_app")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup:
    logger.info("Initializing Healthcare Assistant & Analytics API...")
    Base.metadata.create_all(bind=engine)
    
    # Train/load ML model & clinical datasets
    ml_service.initialize()

    # Seed demo consultations if table is empty
    with SessionLocal() as db:
        seed_consultations(num_records=150, db=db)

    logger.info("Application startup complete. Ready to receive requests.")
    yield
    # Shutdown:
    logger.info("Application shutting down.")

app = FastAPI(
    title="Health Condition and Diagonists API",
    description="Production-grade clinical decision support and diagnostic intelligence platform.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Configure CORS
cors_origins_env = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000")
allowed_origins = [orig.strip() for orig in cors_origins_env.split(",") if orig.strip()]
# Also allow local dev wildcard or common ports
if "*" not in allowed_origins:
    allowed_origins.extend(["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174"])

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all for seamless local development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health_router)
app.include_router(taxonomy_router)
app.include_router(predict_router)
app.include_router(chat_router)
app.include_router(dashboard_router)
app.include_router(analytics_router)
app.include_router(consultations_router)

# Mount frontend production build if available
frontend_dist_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "frontend", "dist")
if os.path.exists(frontend_dist_path):
    from fastapi.staticfiles import StaticFiles
    from fastapi.responses import FileResponse

    assets_path = os.path.join(frontend_dist_path, "assets")
    if os.path.exists(assets_path):
        app.mount("/assets", StaticFiles(directory=assets_path), name="assets")

    @app.get("/")
    async def serve_index():
        index_file = os.path.join(frontend_dist_path, "index.html")
        return FileResponse(
            index_file,
            headers={
                "Cache-Control": "no-cache, no-store, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0"
            }
        )

    # Catch-all fallback for SPA client-side routing & static assets
    @app.get("/{full_path:path}")
    async def serve_spa_fallback(full_path: str):
        target = os.path.join(frontend_dist_path, full_path)
        if os.path.exists(target) and os.path.isfile(target):
            return FileResponse(target)
        index_file = os.path.join(frontend_dist_path, "index.html")
        return FileResponse(
            index_file,
            headers={
                "Cache-Control": "no-cache, no-store, must-revalidate",
                "Pragma": "no-cache",
                "Expires": "0"
            }
        )
else:
    @app.get("/")
    def root():
        return {
            "name": "Health Condition and Diagonists API",
            "status": "operational",
            "documentation": "/docs",
            "health": "/api/health"
        }
