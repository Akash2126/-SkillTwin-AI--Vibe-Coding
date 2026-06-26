from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.database import init_db
from app.routers.auth import router as auth_router
from app.routers.resume import router as resume_router
from app.routers.twin import router as twin_router
from app.routers.jobs import router as jobs_router
from app.routers.skills import router as skills_router
from app.routers.roadmap import router as roadmap_router
from app.routers.coach import router as coach_router
from app.routers.interview import router as interview_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables on startup
    init_db()
    yield

app = FastAPI(
    title="SkillTwin AI API",
    description="Startup-grade AI Career Intelligence Platform Backend API",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Attach Routers
app.include_router(auth_router, prefix="/api/auth", tags=["Auth"])
app.include_router(resume_router, prefix="/api/resume", tags=["Resume Upload & Analysis"])
app.include_router(twin_router, prefix="/api/twin", tags=["Career Twin Dashboard"])
app.include_router(jobs_router, prefix="/api/jobs", tags=["Job Match Engine"])
app.include_router(skills_router, prefix="/api/skills", tags=["Skill Gap Analysis"])
app.include_router(roadmap_router, prefix="/api/roadmap", tags=["Learning Roadmap"])
app.include_router(coach_router, prefix="/api/coach", tags=["AI Career Coach"])
app.include_router(interview_router, prefix="/api/interview", tags=["Interview Prep"])

@app.get("/")
def read_root():
    return {"message": "SkillTwin AI API is online and fully functional"}
