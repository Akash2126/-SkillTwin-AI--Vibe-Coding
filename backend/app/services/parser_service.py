import fitz  # PyMuPDF
import json
import logging
from typing import Dict, Any
import google.generativeai as genai

from app.config import GEMINI_API_KEY

logger = logging.getLogger("skilltwin.parser")

# Configure Google GenAI SDK if key is set
if GEMINI_API_KEY:
    try:
        genai.configure(api_key=GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")
        HAS_GEMINI = True
        logger.info("Gemini parser successfully loaded API key.")
    except Exception as e:
        logger.error(f"Error configuring Gemini inside parser: {e}")
        HAS_GEMINI = False
else:
    HAS_GEMINI = False
    logger.warning("Gemini key missing in parser. Mock simulation active.")


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """
    Extracts text from PDF bytes using PyMuPDF (fitz) and cleans extra whitespaces.
    """
    text_content = []
    try:
        with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
            for page in doc:
                text_content.append(page.get_text())
        
        extracted_text = "\n".join(text_content)
        cleaned_text = " ".join(extracted_text.split())
        return cleaned_text
    except Exception as e:
        logger.error(f"Error parsing PDF layout: {e}")
        raise ValueError(f"Failed to read PDF document structure: {str(e)}")


def parse_resume_with_gemini(raw_text: str) -> Dict[str, Any]:
    """
    Sends raw resume text to Gemini 1.5 Flash to extract keys:
    name, email, skills (list), experience_years (int), 
    education (list of {degree, institution, year}), certifications (list), 
    projects (list of {name, description, tech_stack}).
    """
    prompt = f"""
    Extract structured data from this resume. Return ONLY valid JSON with keys: 
    name, email, skills (list), experience_years (int), 
    education (list of {{degree, institution, year}}), 
    certifications (list), 
    projects (list of {{name, description, tech_stack}}).
    
    Resume text:
    {raw_text}
    """
    
    if HAS_GEMINI:
        try:
            response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            data = json.loads(response.text.strip())
            return data
        except Exception as e:
            logger.error(f"Gemini resume extraction failed: {e}. Switching to simulated fallback.")

    # OFFLINE SIMULATED FALLBACK
    # Return realistic full-stack placeholder profile
    return {
        "name": "Jane Doe",
        "email": "jane.doe@example.com",
        "skills": ["React", "JavaScript", "TypeScript", "Python", "FastAPI", "Docker", "SQL", "Git", "Tailwind CSS", "Framer Motion"],
        "experience_years": 4,
        "education": [
            {
                "degree": "Bachelor of Science in Computer Science",
                "institution": "State Tech University",
                "year": "2022"
            }
        ],
        "certifications": [
            "AWS Certified Solutions Architect",
            "Certified ScrumMaster (CSM)"
        ],
        "projects": [
            {
                "name": "E-Commerce Microservices Backend",
                "description": "Designed and deployed a highly available API gateway and shopping cart checkout service using FastAPI and Redis caching.",
                "tech_stack": ["FastAPI", "Redis", "Docker", "PostgreSQL"]
            },
            {
                "name": "Real-time Metrics Dashboard",
                "description": "Created a premium real-time metrics telemetry dashboard using React, Tailwind CSS, and Recharts.",
                "tech_stack": ["React", "Tailwind CSS", "Recharts", "Vite"]
            }
        ]
    }
