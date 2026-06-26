from datetime import datetime
from typing import Optional, List, Dict, Any
from enum import Enum
from sqlmodel import Field, SQLModel, Relationship, Column, JSON

# ==========================================
# ENUMS
# ==========================================

class RoadmapCategory(str, Enum):
    COURSE = "Course"
    PROJECT = "Project"

class RoadmapStatus(str, Enum):
    TODO = "Todo"
    IN_PROGRESS = "In-Progress"
    DONE = "Done"

class InterviewDifficulty(str, Enum):
    EASY = "Easy"
    MEDIUM = "Medium"
    HARD = "Hard"

# ==========================================
# DATABASE MODELS
# ==========================================

class User(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(unique=True, index=True)
    hashed_password: str
    full_name: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    career_twin: Optional["CareerTwin"] = Relationship(
        back_populates="user", 
        sa_relationship_kwargs={"uselist": False, "cascade": "all, delete-orphan"}
    )
    roadmap_steps: List["RoadmapStep"] = Relationship(
        back_populates="user",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"}
    )
    coach_sessions: List["CoachSession"] = Relationship(
        back_populates="user",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"}
    )
    interview_cards: List["InterviewCard"] = Relationship(
        back_populates="user",
        sa_relationship_kwargs={"cascade": "all, delete-orphan"}
    )

class CareerTwin(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", unique=True)
    job_title: Optional[str] = None
    target_role: Optional[str] = None
    experience_level: Optional[str] = None
    bio: Optional[str] = None
    skills: List[str] = Field(default=[], sa_column=Column(JSON))
    strengths: List[str] = Field(default=[], sa_column=Column(JSON))
    weaknesses: List[str] = Field(default=[], sa_column=Column(JSON))
    parsed_resume_text: Optional[str] = None
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="career_twin")

class JobListing(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    title: str
    company: str
    location: str
    description: str
    requirements: List[str] = Field(default=[], sa_column=Column(JSON))
    salary_range: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class JobMatch(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    job_id: int = Field(foreign_key="joblisting.id")
    score: float  # Score from 0 to 100
    gap_details: Dict[str, Any] = Field(default={}, sa_column=Column(JSON))  # { "missing_skills": [...], "matching_skills": [...] }

class RoadmapStep(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    stage: int
    title: str
    description: str
    duration: str
    category: RoadmapCategory = Field(sa_column=Column(JSON))  # Stored as text/string in JSON/sqlite
    status: RoadmapStatus = Field(default=RoadmapStatus.TODO, sa_column=Column(JSON))
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="roadmap_steps")

class CoachSession(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    session_name: str
    messages: List[Dict[str, Any]] = Field(default=[], sa_column=Column(JSON))  # [{"role": "user"|"model", "content": "..."}]
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="coach_sessions")

class InterviewCard(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id")
    question: str
    ideal_answer: str
    difficulty: InterviewDifficulty = Field(sa_column=Column(JSON))
    user_rating: Optional[int] = Field(default=None, nullable=True)  # self-evaluated rating 1-10
    type: Optional[str] = Field(default="Technical", nullable=True)  # Behavioral or Technical
    
    # Relationships
    user: Optional[User] = Relationship(back_populates="interview_cards")


# ==========================================
# PYDANTIC SCHEMAS (API REQUESTS/RESPONSES)
# ==========================================

class UserRegister(SQLModel):
    email: str
    password: str
    full_name: str

class UserLogin(SQLModel):
    email: str
    password: str

class Token(SQLModel):
    access_token: str
    token_type: str
    user_id: int
    full_name: str
    email: str

class TokenData(SQLModel):
    email: Optional[str] = None

class UserOut(SQLModel):
    id: int
    email: str
    full_name: str
    created_at: datetime

class CareerTwinOut(SQLModel):
    id: int
    user_id: int
    job_title: Optional[str]
    target_role: Optional[str]
    experience_level: Optional[str]
    bio: Optional[str]
    skills: List[str]
    strengths: List[str]
    weaknesses: List[str]
    updated_at: datetime

class CareerTwinUpdate(SQLModel):
    job_title: Optional[str] = None
    target_role: Optional[str] = None
    experience_level: Optional[str] = None
    bio: Optional[str] = None
    skills: Optional[List[str]] = None
    strengths: Optional[List[str]] = None
    weaknesses: Optional[List[str]] = None

class JobListingOut(SQLModel):
    id: int
    title: str
    company: str
    location: str
    description: str
    requirements: List[str]
    salary_range: Optional[str]

class JobMatchOut(SQLModel):
    id: int
    job: JobListing
    score: float
    gap_details: Dict[str, Any]

class RoadmapStepUpdate(SQLModel):
    status: RoadmapStatus

class CoachSessionCreate(SQLModel):
    session_name: str

class CoachMessageInput(SQLModel):
    content: str

class InterviewCardUpdate(SQLModel):
    user_rating: Optional[int] = None
