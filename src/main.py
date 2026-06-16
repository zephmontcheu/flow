import logging
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import SQLModel

from src.api.router import router
from src.core.config import settings
from src.core.database import engine
from src.scheduler.cron import scheduler

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    SQLModel.metadata.create_all(engine)
    logger.info("Database tables created")
    
    from sqlmodel import Session, select
    from src.models.db_models import Skill
    
    with Session(engine) as session:
        predefined_skills = [
            {"name": "Code Analysis", "description": "Review and analyze source code for bugs and improvements.", "is_predefined": True},
            {"name": "UI Design", "description": "Design user interfaces and user experiences.", "is_predefined": True},
            {"name": "Data Mining", "description": "Extract insights and patterns from large datasets.", "is_predefined": True},
            {"name": "Copywriting", "description": "Write compelling marketing and product copy.", "is_predefined": True},
            {"name": "API Integration", "description": "Integrate third-party APIs into applications.", "is_predefined": True},
        ]
        
        for skill_data in predefined_skills:
            existing = session.exec(select(Skill).where(Skill.name == skill_data["name"])).first()
            if not existing:
                session.add(Skill(**skill_data))
        
        session.commit()
        logger.info("Database seeded with predefined skills")

    scheduler.start()
    logger.info("Scheduler started")

    yield

    scheduler.shutdown(wait=False)
    logger.info("Scheduler stopped")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],  # Allows all methods
    allow_headers=["*"],  # Allows all headers
)

app.include_router(router)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "version": settings.APP_VERSION}
