from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from sqlmodel import Session, select
import logging
from datetime import datetime

from app.database import get_session
from app.auth import get_current_user
from app.models import User, CareerTwin
from app.services.parser_service import extract_text_from_pdf, parse_resume_with_gemini
from app.services.chroma_service import upsert_user_profile_embedding

router = APIRouter()
logger = logging.getLogger("skilltwin.resume_router")

@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Multipart upload for PDF resume. Extracts layout text, parses with Gemini AI,
    updates User CareerTwin, upserts profile to ChromaDB, and returns parsed JSON data.
    """
    if not file.filename.endswith('.pdf'):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF resume uploads are supported."
        )
        
    try:
        # 1. Read file bytes and extract text using PyMuPDF
        file_bytes = await file.read()
        raw_text = extract_text_from_pdf(file_bytes)
        
        if not raw_text.strip():
            raise ValueError("The uploaded PDF appears to be empty or contains unscannable image text.")
            
        # 2. Structure text using Gemini
        parsed_data = parse_resume_with_gemini(raw_text)
        
        # 3. Retrieve or create CareerTwin database entry
        statement = select(CareerTwin).where(CareerTwin.user_id == current_user.id)
        db_twin = session.exec(statement).first()
        
        if not db_twin:
            db_twin = CareerTwin(user_id=current_user.id)
            
        # 4. Map values from parsed JSON to CareerTwin SQLModel
        skills_list = parsed_data.get("skills", [])
        exp_years = parsed_data.get("experience_years", 0)
        
        # Derive experience level string
        if exp_years < 2:
            exp_level = "Entry-Level"
        elif exp_years <= 5:
            exp_level = "Mid-Level"
        else:
            exp_level = "Senior-Level"
            
        # Guess primary title from skills
        skills_lower = [s.lower() for s in skills_list]
        if any(x in skills_lower for x in ["react", "vue", "angular", "frontend", "css"]):
            guessed_title = "Frontend Engineer"
        elif any(x in skills_lower for x in ["tensorflow", "pytorch", "machine learning", "ml"]):
            guessed_title = "ML Engineer"
        elif any(x in skills_lower for x in ["aws", "devops", "docker", "kubernetes"]):
            guessed_title = "DevOps Engineer"
        else:
            guessed_title = "Full Stack Developer"
            
        db_twin.job_title = guessed_title
        db_twin.target_role = f"Senior {guessed_title}" if exp_level != "Senior-Level" else f"Lead {guessed_title}"
        db_twin.experience_level = exp_level
        
        # Construct summary bio
        db_twin.bio = f"Experienced {guessed_title} with {exp_years} years in software engineering. Skilled in {', '.join(skills_list[:4])}."
        db_twin.skills = skills_list
        
        # Define strengths and weaknesses based on profile
        db_twin.strengths = ["Technical feature execution", "Cross-functional communication", "Prototyping"]
        
        devops_skills = ["docker", "kubernetes", "aws", "gcp", "ci/cd", "terraform"]
        has_devops = any(x in skills_lower for x in devops_skills)
        db_twin.weaknesses = ["Database replicas tuning", "Automated QA integrations"] if has_devops else ["Cloud deployments automation", "CI/CD setups"]
        
        db_twin.parsed_resume_text = raw_text
        db_twin.updated_at = datetime.utcnow()
        
        session.add(db_twin)
        session.commit()
        session.refresh(db_twin)
        
        # 5. Trigger vector database upsert for user's skill profile
        upsert_user_profile_embedding(
            user_id=current_user.id,
            skills=skills_list,
            target_role=db_twin.target_role
        )
        
        # 6. Return Gemini parsed JSON data
        return parsed_data
        
    except ValueError as ve:
         raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(ve)
        )
    except Exception as e:
        logger.error(f"Error executing resume upload routing: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred during resume parsing: {str(e)}"
        )
