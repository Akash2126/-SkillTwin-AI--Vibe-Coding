import json
import logging
import asyncio
from typing import List, Dict, Any, Optional
import google.generativeai as genai

from app.config import GEMINI_API_KEY

logger = logging.getLogger("skilltwin.gemini")

# Configure SDK
if GEMINI_API_KEY:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        HAS_GEMINI = True
        logger.info("Gemini service streaming configured.")
    except Exception as e:
        logger.error(f"Error configuring Gemini: {e}")
        HAS_GEMINI = False
else:
    HAS_GEMINI = False
    logger.warning("No Gemini API key. Offline simulated streaming active.")


def build_system_prompt(user_profile: Dict[str, Any]) -> str:
    """
    Constructs the specialized system instruction prompt for the career coach.
    """
    name = user_profile.get("name", "Professional")
    target_role = user_profile.get("target_role", "Specialist")
    skills = ", ".join(user_profile.get("skills", []))
    gaps = ", ".join(user_profile.get("gaps", []))
    exp = user_profile.get("exp", 3)
    
    return (
        f"You are SkillTwin AI Career Coach. User: {name}. Target role: {target_role}. "
        f"Current skills: {skills}. Missing skills: {gaps}. Experience: {exp} years. "
        f"Give concise, actionable, motivating career advice in 2-4 sentences per response."
    )


async def stream_coach_response(
    session_id: int, 
    user_message: str, 
    history: List[Dict[str, Any]], 
    user_profile: Dict[str, Any]
):
    """
    Asynchronous generator yielding streamed chunks of text response from Gemini 1.5 Flash.
    Includes simulated word-level streaming sleeps for offline mode.
    """
    sys_prompt = build_system_prompt(user_profile)
    
    if HAS_GEMINI:
        try:
            # Build conversation history in format suitable for Gemini SDK
            # We combine the system prompt at the beginning
            full_prompt = f"{sys_prompt}\n\n"
            
            # Append prior messages
            for msg in history:
                role = "User" if msg["role"] == "user" else "Coach"
                full_prompt += f"{role}: {msg['content']}\n"
                
            full_prompt += f"User: {user_message}\nCoach:"
            
            # Trigger streaming generation
            response = model.generate_content(full_prompt, stream=True)
            
            for chunk in response:
                if chunk.text:
                    yield chunk.text
                    # Minor yield breather
                    await asyncio.sleep(0.01)
            return
        except Exception as e:
            logger.error(f"Gemini streaming failed: {e}. Falling back to offline simulation.")

    # OFFLINE STREAMING SIMULATION
    last_query = user_message.lower()
    
    # 1. Custom mock responses based on keywords
    if "resume" in last_query:
        response_text = (
            f"To optimize your resume for {user_profile.get('target_role')}, align your projects to showcase "
            f"business impact using your core skills. Emphasize metrics like latency decreases or feature "
            f"delivery velocities rather than simple descriptions. Let's draft a bullet point for one of your projects."
        )
    elif "jobs" in last_query or "match" in last_query:
        response_text = (
            f"Your current profile aligns strongly with Full Stack roles, but we need to address cloud deployment "
            f"gaps to hit an 85%+ match score. Focus on adding containerization frameworks to your twin profile. "
            f"This will immediately open up senior engineering listings."
        )
    elif "roadmap" in last_query or "learn" in last_query:
        response_text = (
            f"I recommend tackling containerization first on your learning roadmap. Build a mini dockerized FastAPI "
            f"service to gain confidence. Once that's complete, the transition to AWS VPCs will feel much more natural."
        )
    elif "interview" in last_query or "prep" in last_query:
        response_text = (
            f"For your upcoming interviews, prepare a solid behavioral story about resolving conflicts using the "
            f"STAR method. Also, study SQL indexing and REST security parameters, as they are standard requirements. "
            f"Would you like me to quiz you on a technical question?"
        )
    else:
        response_text = (
            f"I have reviewed your Career Twin credentials, {user_profile.get('name')}. To transition successfully into your "
            f"target role as a {user_profile.get('target_role')}, focus on closing gaps in cloud deployment pipelines. "
            f"Let's outline your first milestone goal today."
        )

    # 2. Yield words dynamically to simulate token streams
    words = response_text.split(" ")
    for idx, word in enumerate(words):
        yield word + (" " if idx < len(words) - 1 else "")
        # Yield sleep duration to mimic writing speed
        await asyncio.sleep(0.06)


# Legacy mock services support (remains unmodified for backwards compatibility)
def parse_resume_with_ai(resume_text: str) -> Dict[str, Any]:
    # Mock data simulator
    return {
        "job_title": "Software Engineer",
        "target_role": "Senior Full-Stack Engineer",
        "experience_level": "Mid-Level",
        "bio": "Result-driven developer.",
        "skills": ["React", "Python", "SQL"],
        "strengths": ["Full-stack feature delivery"],
        "weaknesses": ["Cloud infra"]
    }

def generate_roadmap_with_ai(skills: List[str], target_role: str, experience_level: str) -> List[Dict[str, Any]]:
    return []

def chat_with_coach(messages: List[Dict[str, str]], user_profile: Dict[str, Any]) -> str:
    return "Coach response mock."

def generate_interview_questions(target_role: str, skills: List[str]) -> List[Dict[str, Any]]:
    return []
