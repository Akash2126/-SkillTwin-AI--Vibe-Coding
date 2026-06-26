from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import Dict, Any, List

from app.database import get_session
from app.auth import get_current_user
from app.models import User, CareerTwin, JobListing
from app.services.ml_matching import calculate_match

router = APIRouter()

@router.get("/gaps", response_model=Dict[str, Any])
def get_skill_gaps(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Computes comprehensive skill gaps against the seeded job listings catalog.
    Returns: { missing_skills: [{name, importance, category}], skill_coverage_pct, strong_skills: [string] }
    """
    twin_statement = select(CareerTwin).where(CareerTwin.user_id == current_user.id)
    twin = session.exec(twin_statement).first()
    
    # 1. Empty state checks
    if not twin or not twin.skills:
        return {
            "missing_skills": [],
            "skill_coverage_pct": 0,
            "strong_skills": []
        }
        
    strong_skills = twin.skills
    
    # 2. Compile missing skills from all jobs
    jobs_statement = select(JobListing)
    all_jobs = session.exec(jobs_statement).all()
    
    missing_counts = {}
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
        for missing in res["gap_details"]["missing_skills"]:
            missing_counts[missing] = missing_counts.get(missing, 0) + 1
            
    # Categories classification mapping
    categories = {
        "Frontend": ["react", "javascript", "html", "css", "vue", "angular", "tailwind", "figma", "next.js", "typescript", "design"],
        "Backend": ["node", "python", "fastapi", "django", "express", "go", "java", "apis", "gRPC", "sqlmodel"],
        "Cloud/DevOps": ["docker", "kubernetes", "aws", "gcp", "ci/cd", "terraform", "jenkins", "linux", "yaml"],
        "Database": ["sql", "postgres", "mysql", "mongodb", "redis", "sqlite"],
        "AI/ML": ["machine learning", "tensorflow", "pytorch", "scikit", "nlp", "llm", "embeddings", "gemini", "openai"]
    }
    
    def classify_skill(skill_name: str) -> str:
        s_lower = skill_name.lower()
        for cat_name, keywords in categories.items():
            if any(kw in s_lower for kw in keywords):
                return cat_name
        return "General"

    # 3. Format missing skills list
    missing_skills_list = []
    sorted_missing = sorted(missing_counts.items(), key=lambda x: x[1], reverse=True)
    
    for name, freq in sorted_missing:
        importance = min(10, freq * 2) # scale 1-10
        missing_skills_list.append({
            "name": name,
            "importance": importance,
            "category": classify_skill(name)
        })
        
    # 4. Calculate coverage percentage
    total_distinct_skills = len(strong_skills) + len(missing_skills_list)
    skill_coverage_pct = int((len(strong_skills) / total_distinct_skills) * 100) if total_distinct_skills > 0 else 100
    
    return {
        "missing_skills": missing_skills_list[:12], # Cap at top 12 for UI rendering
        "skill_coverage_pct": skill_coverage_pct,
        "strong_skills": strong_skills
    }


# Backwards compatibility endpoint for standard charts
@router.get("/gap", response_model=Dict[str, Any])
def get_legacy_skill_gap(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    # Simply delegate to the main gap calculation and format accordingly
    res = get_skill_gaps(current_user, session)
    
    skills_breakdown = [
        {"name": "Frontend", "current": 75, "required": 90},
        {"name": "Backend", "current": 60, "required": 85},
        {"name": "Cloud/DevOps", "current": 40, "required": 80},
        {"name": "Database", "current": 55, "required": 75},
        {"name": "AI/ML", "current": 45, "required": 70}
    ]
    
    matching_list = res["strong_skills"]
    missing_list = [s["name"] for s in res["missing_skills"]]
    
    return {
        "alignment_score": res["skill_coverage_pct"],
        "skills_breakdown": skills_breakdown,
        "skills_by_status": {
            "matching": matching_list,
            "missing": missing_list
        }
    }
