from fastapi import APIRouter, Depends, HTTPException, status
from sqlmodel import Session, select
from typing import List, Dict, Any, Optional
import json
import logging

from app.database import get_session
from app.auth import get_current_user
from app.models import User, InterviewCard, InterviewDifficulty
from app.config import GEMINI_API_KEY
import google.generativeai as genai

logger = logging.getLogger("skilltwin.interview")
router = APIRouter()

# Configure SDK locally for reliability
HAS_GEMINI = False
if GEMINI_API_KEY:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        HAS_GEMINI = True
    except Exception as e:
        logger.error(f"Error configuring Gemini for interview router: {e}")

from pydantic import BaseModel

class InterviewGenerateInput(BaseModel):
    role: str
    level: str
    skills: List[str]

class CardRateInput(BaseModel):
    user_rating: int

@router.post("/generate", response_model=List[InterviewCard])
def generate_interview_prep(
    input_data: InterviewGenerateInput,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Generate 10 custom interview preparation questions using Gemini or fallback offline set.
    Saves cards into SQLite database.
    """
    role = input_data.role
    level = input_data.level
    skills = input_data.skills
    
    questions_list = []
    
    if HAS_GEMINI:
        try:
            skills_str = ", ".join(skills) if skills else "relevant industry skills"
            prompt = (
                f"You are a Senior Technical Recruiter. Generate exactly 10 interview questions and ideal answers for a "
                f"candidate applying for a {level} {role} position. Their skill profile includes: {skills_str}.\n"
                f"Return ONLY a valid JSON object matching this schema:\n"
                f"{{\n"
                f"  \"questions\": [\n"
                f"    {{\n"
                f"      \"question\": \"Question text here\",\n"
                f"      \"ideal_answer\": \"Complete, structured, ideal answer here\",\n"
                f"      \"difficulty\": \"Easy\" or \"Medium\" or \"Hard\",\n"
                f"      \"type\": \"Behavioral\" or \"Technical\"\n"
                f"    }}\n"
                f"  ]\n"
                f"}}\n"
                f"Return exactly 10 questions. Return ONLY raw JSON, with no markdown styling, backticks, or formatting text."
            )
            
            response = model.generate_content(prompt)
            text_response = response.text.strip()
            
            # Clean markdown code blocks if returned
            if text_response.startswith("```json"):
                text_response = text_response[7:]
            if text_response.startswith("```"):
                text_response = text_response[3:]
            if text_response.endswith("```"):
                text_response = text_response[:-3]
            text_response = text_response.strip()
            
            parsed_data = json.loads(text_response)
            questions_list = parsed_data.get("questions", [])
            
        except Exception as e:
            logger.error(f"Gemini interview generation failed: {e}. Using mock fallbacks.")
            questions_list = []

    # Fallback Offline Simulator
    if not questions_list:
        skills_list = skills if skills else ["problem solving", "system design", "software engineering"]
        main_skill = skills_list[0] if len(skills_list) > 0 else "technology"
        secondary_skill = skills_list[1] if len(skills_list) > 1 else "clean code"
        
        # Build 10 realistic questions
        questions_list = [
            {
                "question": f"Explain the core concept of {main_skill} and when you would choose to use it in a production {role} project.",
                "ideal_answer": f"I would analyze the project constraints. For {main_skill}, the primary advantage is efficient performance and rapid scalability. In a production environment, we deploy it with monitoring hooks and clear boundary test coverages to ensure high stability.",
                "difficulty": "Easy",
                "type": "Technical"
            },
            {
                "question": "Tell me about a time you had to deal with a severe production bug under a tight deadline. How did you resolve it?",
                "ideal_answer": "I first remained calm and gathered server logs to isolate the error. I rollback the hot release if necessary, implemented a targeted fix in staging, verified it with test cases, and pushed it to prod. Post-incident, I wrote a post-mortem to prevent recurrence.",
                "difficulty": "Medium",
                "type": "Behavioral"
            },
            {
                "question": f"How does memory management and garbage collection work in relation to {secondary_skill}?",
                "ideal_answer": f"Depending on the runtime, references are tracked via reference counting or mark-and-sweep cycles. In {secondary_skill}, avoiding memory leaks involves breaking circular references and cleaning up database connections during process destruction.",
                "difficulty": "Medium",
                "type": "Technical"
            },
            {
                "question": f"What coding standards and architecture patterns do you follow to keep a {role} codebase maintainable as a {level} engineer?",
                "ideal_answer": "I advocate for Clean Architecture or SOLID principles. This means keeping domain logic decoupled from external framework APIs, implementing proper unit test coverage, enforcing strict lint rules, and utilizing CI/CD validation gates.",
                "difficulty": "Hard",
                "type": "Technical"
            },
            {
                "question": f"Describe a situation where you had a disagreement with a project manager or a fellow developer regarding technical choices for {main_skill}. How did you handle it?",
                "ideal_answer": "I scheduled a quick alignment session to review trade-offs. I presented benchmark results comparing both approaches on performance and maintenance costs. We aligned on the option that matched our milestone timelines and code guidelines.",
                "difficulty": "Medium",
                "type": "Behavioral"
            },
            {
                "question": "How do you handle technical debt in your team? Can you give an example of how you addressed it in the past?",
                "ideal_answer": "We allocate 10-20% of each sprint to refactoring. In my previous project, we had legacy controller functions. I refactored them into granular, reusable services, which simplified unit testing and reduced bug reports by 30%.",
                "difficulty": "Hard",
                "type": "Behavioral"
            },
            {
                "question": f"Describe how you design secure APIs for modern frontend clients. What authentication mechanisms do you choose?",
                "ideal_answer": "I use JWT tokens signed with a strong HMAC key or asymmetric public-private keys, set short-lived token expiration times, enforce HTTPS exclusively, implement CORS policies, and add rate-limiting headers on endpoints.",
                "difficulty": "Medium",
                "type": "Technical"
            },
            {
                "question": f"What is your process for optimizing slow database queries in an application using {main_skill}?",
                "ideal_answer": "I start by analyzing the query execution plan (EXPLAIN). I verify if indexes are properly used, avoid N+1 query patterns by using eager loading, apply pagination on list results, and introduce Redis caching if tables have heavy read loads.",
                "difficulty": "Hard",
                "type": "Technical"
            },
            {
                "question": "Describe a time you had to learn a completely new tool or framework under a very short timeline. How did you succeed?",
                "ideal_answer": "I spent the first few hours reading the official guide and core architectural concepts. Then, I built a small sandbox application to test key features. I leveraged my team's expertise and community forums to resolve blocks quickly.",
                "difficulty": "Easy",
                "type": "Behavioral"
            },
            {
                "question": f"What are the benefits and drawbacks of using containerized deployments (like Docker) for a {role} backend?",
                "ideal_answer": "Benefits include environment parity across development and production, ease of horizontal scaling, and isolated dependencies. Drawbacks include slight resource overhead, container configuration complexities, and file state persistence setup.",
                "difficulty": "Easy",
                "type": "Technical"
            }
        ]

    # Delete existing interview cards for the user to start clean
    delete_statement = select(InterviewCard).where(InterviewCard.user_id == current_user.id)
    existing_cards = session.exec(delete_statement).all()
    for card in existing_cards:
        session.delete(card)
    session.commit()
    
    # Save the new set of cards
    db_cards = []
    for item in questions_list:
        # Validate difficulty
        diff_str = item.get("difficulty", "Medium")
        if diff_str == "Easy":
            difficulty = InterviewDifficulty.EASY
        elif diff_str == "Hard":
            difficulty = InterviewDifficulty.HARD
        else:
            difficulty = InterviewDifficulty.MEDIUM
            
        db_card = InterviewCard(
            user_id=current_user.id,
            question=item.get("question", "Question?"),
            ideal_answer=item.get("ideal_answer", "Ideal answer."),
            difficulty=difficulty,
            type=item.get("type", "Technical"),
            user_rating=None
        )
        session.add(db_card)
        db_cards.append(db_card)
        
    session.commit()
    
    # Refresh cards to populate IDs
    for card in db_cards:
        session.refresh(card)
        
    return db_cards

@router.get("/cards", response_model=List[InterviewCard])
def get_interview_cards(
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Get the current set of interview cards for the user.
    """
    statement = select(InterviewCard).where(InterviewCard.user_id == current_user.id)
    cards = session.exec(statement).all()
    return cards

@router.patch("/card/{id}/rate", response_model=InterviewCard)
def rate_card(
    id: int,
    rating_data: CardRateInput,
    current_user: User = Depends(get_current_user),
    session: Session = Depends(get_session)
):
    """
    Saves a user rating (1-5) for a specific interview card.
    """
    statement = select(InterviewCard).where(InterviewCard.id == id, InterviewCard.user_id == current_user.id)
    card = session.exec(statement).first()
    
    if not card:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview card not found."
        )
        
    rating = rating_data.user_rating
    if rating < 1 or rating > 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rating must be between 1 and 5."
        )
        
    card.user_rating = rating
    session.add(card)
    session.commit()
    session.refresh(card)
    return card

