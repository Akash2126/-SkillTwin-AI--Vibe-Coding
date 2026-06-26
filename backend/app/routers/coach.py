from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlmodel import Session, select
from typing import List, Dict, Any, Optional
from datetime import datetime
import logging

from app.database import get_session, engine
from app.auth import get_current_user
from app.models import User, CareerTwin, CoachSession, CoachSessionCreate, CoachMessageInput
from app.services.gemini_service import stream_coach_response

logger = logging.getLogger("skilltwin.coach")
router = APIRouter()

@router.get("/sessions", response_model=List[CoachSession])
def get_sessions(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Get all career coach chat sessions for the current user.
    """
    statement = select(CoachSession).where(CoachSession.user_id == current_user.id).order_by(CoachSession.updated_at.desc())
    sessions = session.exec(statement).all()
    return sessions

@router.post("/session", status_code=status.HTTP_201_CREATED)
def create_session(
    input_data: Optional[CoachSessionCreate] = None,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Start a new chat session with the Career Coach.
    """
    # Count existing sessions for unique naming
    statement = select(CoachSession).where(CoachSession.user_id == current_user.id)
    existing_count = len(session.exec(statement).all())
    
    session_name = (input_data.session_name if input_data else None) or f"Strategy Session #{existing_count + 1}"
    
    welcome_message = {
        "role": "model",
        "content": f"Hello! I am your SkillTwin Career Coach. Let's work together to hit your career goals. How can I support you today?"
    }
    
    db_session = CoachSession(
        user_id=current_user.id,
        session_name=session_name,
        messages=[welcome_message],
        updated_at=datetime.utcnow()
    )
    
    session.add(db_session)
    session.commit()
    session.refresh(db_session)
    
    # Return both session_id and the session details for full client compatibility
    return {
        "session_id": db_session.id,
        "id": db_session.id,
        "session_name": db_session.session_name,
        "messages": db_session.messages,
        "updated_at": db_session.updated_at
    }

# Also support POST /sessions for backwards compatibility/fallback
@router.post("/sessions", status_code=status.HTTP_201_CREATED)
def create_session_legacy(
    input_data: Optional[CoachSessionCreate] = None,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    return create_session(input_data, current_user, session)

@router.get("/sessions/{session_id}", response_model=CoachSession)
@router.get("/session/{session_id}", response_model=CoachSession)
def get_session_details(
    session_id: int,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Get message history of a single chat session.
    """
    statement = select(CoachSession).where(CoachSession.id == session_id, CoachSession.user_id == current_user.id)
    db_session = session.exec(statement).first()
    
    if not db_session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found."
        )
        
    return db_session

@router.post("/chat/{session_id}")
async def chat_stream(
    session_id: int,
    message_input: CoachMessageInput,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Stream chat response from the Gemini coach and save message history upon completion.
    """
    # 1. Fetch current session and make sure it exists
    statement = select(CoachSession).where(CoachSession.id == session_id, CoachSession.user_id == current_user.id)
    db_session = session.exec(statement).first()
    if not db_session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found."
        )
        
    # 2. Fetch career twin context
    twin_statement = select(CareerTwin).where(CareerTwin.user_id == current_user.id)
    twin = session.exec(twin_statement).first()
    
    twin_profile = {
        "name": current_user.full_name,
        "target_role": "Software Engineer",
        "skills": [],
        "gaps": [],
        "exp": 3
    }
    if twin:
        # Determine approximate years of experience based on level
        exp_years = 3
        if twin.experience_level:
            lvl = twin.experience_level.lower()
            if "junior" in lvl or "entry" in lvl:
                exp_years = 1
            elif "senior" in lvl:
                exp_years = 6
            elif "lead" in lvl or "principal" in lvl or "manager" in lvl:
                exp_years = 10
        
        twin_profile = {
            "name": current_user.full_name,
            "target_role": twin.target_role or "Specialist",
            "skills": twin.skills or [],
            "gaps": twin.weaknesses or [],
            "exp": exp_years
        }
    
    # 3. Message history
    history = list(db_session.messages)
    user_message = message_input.content
    
    # Generator yielding text chunks and saving history at completion
    async def response_generator():
        accumulated_text = ""
        try:
            async for chunk in stream_coach_response(session_id, user_message, history, twin_profile):
                accumulated_text += chunk
                yield chunk
            
            # Save both message exchange to database
            with Session(engine) as db:
                stmt = select(CoachSession).where(CoachSession.id == session_id)
                session_to_update = db.exec(stmt).first()
                if session_to_update:
                    updated_messages = list(session_to_update.messages)
                    updated_messages.append({"role": "user", "content": user_message})
                    updated_messages.append({"role": "model", "content": accumulated_text})
                    session_to_update.messages = updated_messages
                    session_to_update.updated_at = datetime.utcnow()
                    db.add(session_to_update)
                    db.commit()
        except Exception as e:
            logger.error(f"Error during streaming or db update: {e}")
            yield f"\n[Error: {str(e)}]"
            
    return StreamingResponse(response_generator(), media_type="text/plain")

