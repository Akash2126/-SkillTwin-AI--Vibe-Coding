from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List, Dict, Any
import json
import logging
import google.generativeai as genai

from app.database import get_session
from app.auth import get_current_user
from app.models import User, CareerTwin, RoadmapStep, RoadmapCategory, RoadmapStatus, RoadmapStepUpdate
from app.config import GEMINI_API_KEY

router = APIRouter()
logger = logging.getLogger("skilltwin.roadmap_router")

# Configure GenAI SDK if key is active
if GEMINI_API_KEY:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        HAS_GEMINI = True
    except Exception as e:
        logger.error(f"Error configuring Gemini in roadmap router: {e}")
        HAS_GEMINI = False
else:
    HAS_GEMINI = False


@router.get("/", response_model=List[RoadmapStep])
def get_roadmap(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Get all roadmap steps for the current user, ordered by stage.
    """
    statement = select(RoadmapStep).where(RoadmapStep.user_id == current_user.id).order_by(RoadmapStep.stage)
    steps = session.exec(statement).all()
    return steps


@router.post("/generate", response_model=List[RoadmapStep])
def generate_roadmap(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Generates a structured 5-phase career learning roadmap using Gemini.
    Saves elements into database RoadmapStep rows (serializing complex models into description).
    """
    # 1. Fetch user's Career Twin profile
    twin_statement = select(CareerTwin).where(CareerTwin.user_id == current_user.id)
    twin = session.exec(twin_statement).first()
    
    if not twin or not twin.skills:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a resume or enter your skills in the dashboard before generating a roadmap."
        )
        
    # Gather missing skills to send to the coach
    # We query all job requirements that aren't matched in twin skills to compile gap list
    from app.models import JobListing
    from app.services.ml_matching import calculate_match
    
    jobs_statement = select(JobListing)
    all_jobs = session.exec(jobs_statement).all()
    
    missing_set = set()
    twin_dict = {
        "job_title": twin.job_title,
        "target_role": twin.target_role,
        "bio": twin.bio,
        "skills": twin.skills,
        "parsed_resume_text": twin.parsed_resume_text
    }
    
    for job in all_jobs:
        job_dict = {
            "title": job.title,
            "description": job.description,
            "requirements": job.requirements
        }
        res = calculate_match(twin_dict, job_dict)
        missing_set.update(res["gap_details"]["missing_skills"])
        
    gaps_list = list(missing_set)
    gaps_str = ", ".join(gaps_list[:8]) if gaps_list else "System Architecture, DevOps Pipelines, Docker"
    target_role = twin.target_role or "Senior Full-Stack Engineer"
    
    prompt = f"""
    You are a career coach. Create a 5-phase learning roadmap for someone targeting {target_role} who is missing these skills: {gaps_str}. 
    Return ONLY JSON matching this format: 
    {{ 
      "phases": [ 
        {{ 
          "stage": 1, 
          "title": "Phase Title", 
          "duration_weeks": 3, 
          "skills": ["SkillA", "SkillB"], 
          "resources": [
            {{"name": "Resource Name", "url": "https://example.com/course", "type": "Course"}},
            {{"name": "Project Spec Sheet", "url": "https://example.com/project", "type": "Project"}}
          ], 
          "milestone": "Verify completion by building X" 
        }} 
      ] 
    }}
    """
    
    phases_data = None
    
    # 2. Try calling Gemini AI
    if HAS_GEMINI:
        try:
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            raw_json = json.loads(response.text.strip())
            phases_data = raw_json.get("phases")
        except Exception as e:
            logger.error(f"Gemini roadmap generator failed: {e}. Executing mock fallback seeder.")
            
    # 3. Simulated Fallback seeder if key missing or failed
    if not phases_data:
        # Default mock 5-phase roadmap aligned with missing skills
        mock_skills = gaps_list if len(gaps_list) >= 5 else ["Docker", "Kubernetes", "AWS Systems", "System Design", "Unit Testing", "CI/CD Pipelines"]
        
        phases_data = [
          {
            "stage": 1,
            "title": "Foundation: State Management & Advanced React APIs",
            "duration_weeks": 2,
            "skills": [s for s in mock_skills[:2]],
            "resources": [
              {"name": "React Hooks & State Management Guide", "url": "https://react.dev", "type": "Course"},
              {"name": "Interactive State Dashboard Mockup", "url": "https://github.com", "type": "Project"}
            ],
            "milestone": "Build a state-synced client page with complex filters and transitions."
          },
          {
            "stage": 2,
            "title": "Database Optimization & Backend Transactions",
            "duration_weeks": 3,
            "skills": ["SQLModel", "Redis Caching", "API Securities"],
            "resources": [
              {"name": "FastAPI & SQLite Integration Course", "url": "https://fastapi.tiangolo.com", "type": "Course"},
              {"name": "Redis High-Speed Cache Middleware", "url": "https://redis.io", "type": "Project"}
            ],
            "milestone": "Implement a local API transaction engine using SQLite connections."
          },
          {
            "stage": 3,
            "title": "Containerization & CI/CD Pipelines automation",
            "duration_weeks": 2,
            "skills": ["Docker", "YAML Specs", "GitHub Actions"],
            "resources": [
              {"name": "Docker and Containers Fundamentals", "url": "https://www.docker.com", "type": "Course"},
              {"name": "CI/CD automated testing pipeline", "url": "https://github.com/features/actions", "type": "Project"}
            ],
            "milestone": "Containerize backend API service and compile YAML build verification tests."
          },
          {
            "stage": 4,
            "title": "Cloud Blueprinting & Systems Architecture",
            "duration_weeks": 3,
            "skills": ["AWS VPCs", "Serverless blue/green", "System Design"],
            "resources": [
              {"name": "AWS Architect Associate Tutorial", "url": "https://aws.amazon.com", "type": "Course"},
              {"name": "Microservices Blueprint Design Document", "url": "https://freecodecamp.org", "type": "Project"}
            ],
            "milestone": "Design a highly-available cloud hosting layout configuration."
          },
          {
            "stage": 5,
            "title": "Enterprise Operations & Scale Metrics",
            "duration_weeks": 2,
            "skills": ["Kubernetes", "Prometheus logs", "Grafana metrics"],
            "resources": [
              {"name": "Kubernetes orchestration in 4 hours", "url": "https://kubernetes.io", "type": "Course"},
              {"name": "SRE logs audit scripts", "url": "https://grafana.com", "type": "Project"}
            ],
            "milestone": "Deploy cluster config parameters and verify monitoring metrics."
          }
        ]
        
    try:
        # 4. Clear existing roadmap steps for this user
        delete_statement = select(RoadmapStep).where(RoadmapStep.user_id == current_user.id)
        existing_steps = session.exec(delete_statement).all()
        for step in existing_steps:
            session.delete(step)
        session.commit()
        
        # 5. Insert fresh new roadmap steps
        db_steps = []
        for phase in phases_data:
            # Serialize skills, resources, and milestones into a JSON-coded description string
            desc_dict = {
                "milestone": phase.get("milestone", ""),
                "skills": phase.get("skills", []),
                "resources": phase.get("resources", [])
            }
            serialized_description = json.dumps(desc_dict)
            
            # Determine stage category
            cat = RoadmapCategory.PROJECT if phase.get("stage", 1) % 2 == 0 else RoadmapCategory.COURSE
            
            db_step = RoadmapStep(
                user_id=current_user.id,
                stage=phase.get("stage", 1),
                title=phase.get("title", "Milestone Target"),
                description=serialized_description,
                duration=f"{phase.get('duration_weeks', 2)} weeks",
                category=cat,
                status=RoadmapStatus.TODO
            )
            session.add(db_step)
            db_steps.append(db_step)
            
        session.commit()
        
        # Refresh and return
        for step in db_steps:
            session.refresh(step)
            
        db_steps.sort(key=lambda x: x.stage)
        return db_steps
        
    except Exception as e:
        logger.error(f"Error saving generated roadmap: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to record learning roadmap steps: {str(e)}"
        )


@router.patch("/step/{step_id}", response_model=RoadmapStep)
def update_step_status(
    step_id: int,
    update_data: RoadmapStepUpdate,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Update completion status (Todo/In-Progress/Done) of a roadmap step.
    """
    statement = select(RoadmapStep).where(RoadmapStep.id == step_id, RoadmapStep.user_id == current_user.id)
    step = session.exec(statement).first()
    
    if not step:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Learning step milestone not found or unauthorized access."
        )
        
    step.status = update_data.status
    session.add(step)
    session.commit()
    session.refresh(step)
    
    return step
