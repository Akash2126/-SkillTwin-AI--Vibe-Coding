from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List, Dict, Any

from app.database import get_session
from app.auth import get_current_user
from app.models import User, CareerTwin, JobListing
from app.services.ml_matching import compute_vector_job_matches

router = APIRouter()

@router.get("/", response_model=List[JobListing])
def get_jobs(
    session: Session = Depends(get_session),
    current_user: User = Depends(get_current_user)
):
    """
    List all available jobs.
    """
    statement = select(JobListing)
    jobs = session.exec(statement).all()
    return jobs


@router.get("/matches", response_model=List[Dict[str, Any]])
def get_job_matches(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Returns the top 10 job matches calculated using vector similarity or local TF-IDF fallbacks.
    Returns: [{ job_id, title, company, score, matched_skills, missing_skills, description, location, salary_range }]
    """
    # 1. Fetch user's Career Twin profile
    twin_statement = select(CareerTwin).where(CareerTwin.user_id == current_user.id)
    twin = session.exec(twin_statement).first()
    
    # 2. Fetch all job listings
    jobs_statement = select(JobListing)
    all_jobs = session.exec(jobs_statement).all()
    
    # If the user has no twin or no skills, return all jobs with 0 score
    if not twin or not twin.skills:
        empty_matches = []
        for job in all_jobs:
            empty_matches.append({
                "job_id": job.id,
                "title": job.title,
                "company": job.company,
                "location": job.location,
                "salary_range": job.salary_range,
                "score": 0.0,
                "matched_skills": [],
                "missing_skills": job.requirements,
                "description": job.description
            })
        return empty_matches[:10]
        
    # 3. Translate twin to dictionary context
    twin_profile = {
        "job_title": twin.job_title,
        "target_role": twin.target_role,
        "bio": twin.bio,
        "skills": twin.skills,
        "parsed_resume_text": twin.parsed_resume_text
    }
    
    # 4. Compute vector matching similarity
    matches = compute_vector_job_matches(twin_profile, all_jobs, limit=10)
    return matches
