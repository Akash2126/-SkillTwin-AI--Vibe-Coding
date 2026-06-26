import logging
import os
from sqlmodel import Session, select
from app.database import engine, init_db
from app.models import JobListing

# Configure Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("skilltwin.setup_db")

# 10 Startup Job Listings to Seed
SAMPLE_JOBS = [
    {
        "title": "Frontend Engineer",
        "company": "VaporSaaS",
        "location": "San Francisco, CA (Hybrid)",
        "description": "We are looking for a Frontend Engineer to lead the design and implementation of our real-time SaaS analytics dashboards. You will build highly responsive, elegant user interfaces using React, Tailwind CSS, and Framer Motion. You will collaborate closely with product designers to implement premium glassmorphism mockups, manage front-end state architectures, and ensure smooth user navigation flows.",
        "requirements": ["React", "JavaScript", "HTML5", "CSS3", "Tailwind CSS", "Framer Motion", "TypeScript", "Next.js", "Redux Toolkit", "Figma", "Git"],
        "salary_range": "$115,000 - $145,000"
    },
    {
        "title": "ML Engineer",
        "company": "NeuralScale AI",
        "location": "Austin, TX (Onsite)",
        "description": "NeuralScale AI is seeking an ML Engineer to deploy NLP models in production. You will design, train, and optimize predictive algorithms, construct text preprocessing pipelines, fine-tune transformer models, and deploy high-performance API microservices. You will work closely with data scientists to transition research prototypes into scalable production pipelines.",
        "requirements": ["Python", "Scikit-Learn", "TensorFlow", "PyTorch", "NLP", "Pandas", "NumPy", "Docker", "REST APIs", "SQL", "Git"],
        "salary_range": "$135,000 - $175,000"
    },
    {
        "title": "Backend Engineer",
        "company": "FastFlow Data",
        "location": "Remote (US/Canada)",
        "description": "We are seeking a Backend Engineer to scale our transactional messaging systems. You will design clean database schemas, implement low-latency asynchronous APIs in FastAPI, write integrations for caching mechanisms (Redis), manage docker containers, and construct microservices architectures. Core performance optimization and strict REST safety checks are vital.",
        "requirements": ["Python", "FastAPI", "PostgreSQL", "Redis", "Docker", "gRPC", "REST APIs", "Microservices", "SQLModel", "CI/CD", "AWS", "Git"],
        "salary_range": "$125,000 - $160,000"
    },
    {
        "title": "Data Scientist",
        "company": "AnalyticsIQ",
        "location": "New York, NY (Hybrid)",
        "description": "Join our analytics department to identify consumer behavioral insights. You will write data miners, construct mathematical and statistical models, run A/B testing frameworks, generate executive business reports, and manage databases. Strong expertise in predictive data modeling and scientific reasoning is required.",
        "requirements": ["Python", "R", "SQL", "Pandas", "Jupyter", "Tableau", "Statistics", "Machine Learning", "Data Mining", "A/B Testing", "Spark"],
        "salary_range": "$120,000 - $155,000"
    },
    {
        "title": "Product Manager",
        "company": "CorePulse SaaS",
        "location": "New York, NY (Hybrid)",
        "description": "We need a Technical Product Manager to oversee developer-facing API products. You will interface with enterprise client teams, compile product requirement specifications, design agile user stories, construct product roadmaps, prioritize backlogs in Jira, and design wireframe flows in Figma.",
        "requirements": ["Product Strategy", "Agile", "Scrum", "Product Roadmap", "User Research", "Jira", "Confluence", "Figma", "Data Analytics", "A/B Testing"],
        "salary_range": "$110,000 - $145,000"
    },
    {
        "title": "DevOps Engineer",
        "company": "SkyFlow Systems",
        "location": "Remote (Global)",
        "description": "We are looking for a DevOps Engineer to automate and scale our cloud deployment pipelines. You will configure and manage Kubernetes clusters, containerize microservices using Docker, write infrastructure as code configurations using Terraform, build automated GitHub Actions pipelines, and audit site reliability alerts.",
        "requirements": ["Docker", "Kubernetes", "AWS", "CI/CD", "GitHub Actions", "Terraform", "Linux", "Bash", "Prometheus", "Grafana", "Git"],
        "salary_range": "$130,000 - $165,000"
    },
    {
        "title": "Full Stack Developer",
        "company": "SkillTwin Corp",
        "location": "Remote (US/Canada)",
        "description": "Join our founding team to build out new product features. You will own full features from dashboard pages in React to backend REST services in FastAPI. You will configure database migrations, secure user auth endpoints with JWT tokens, compile API integrations, and write comprehensive testing scripts.",
        "requirements": ["React", "Node.js", "Express", "Python", "FastAPI", "SQL", "PostgreSQL", "JavaScript", "TypeScript", "Docker", "Git"],
        "salary_range": "$120,000 - $160,000"
    },
    {
        "title": "AI Engineer",
        "company": "OmniMind Labs",
        "location": "San Francisco, CA (Onsite)",
        "description": "OmniMind Labs is seeking an AI Engineer to integrate state-of-the-art LLMs into our product offerings. You will write agentic workflows using LangChain, configure semantic indexes in ChromaDB, build prompt engineering modules, evaluate model performance parameters, and integrate models via Gemini and OpenAI APIs.",
        "requirements": ["Python", "Gemini API", "OpenAI API", "HuggingFace", "LangChain", "Vector Databases", "Embeddings", "PyTorch", "Prompt Engineering", "Git"],
        "salary_range": "$145,000 - $190,000"
    },
    {
        "title": "Cloud Architect",
        "company": "Apex Cloud Solutions",
        "location": "Austin, TX (Hybrid)",
        "description": "We are seeking a Cloud Architect to design secure, resilient multi-cloud infrastructures. You will compile structural blueprints for serverless backends, configure VPC networks, define IAM user access protocols, review database cluster replicas, and automate infrastructure deployments using Terraform.",
        "requirements": ["AWS", "GCP", "Azure", "Cloud Security", "IAM", "VPC", "Serverless", "Kubernetes", "System Design", "Microservices", "Terraform"],
        "salary_range": "$150,000 - $200,000"
    },
    {
        "title": "UX Designer",
        "company": "DesignGen Labs",
        "location": "Los Angeles, CA",
        "description": "DesignGen is seeking a UX Designer to map premium, user-friendly SaaS client flows. You will run user research interviews, compile comprehensive wireframes and user interaction prototypes, manage our core Design System variables in Figma, and review product styling code in HTML/CSS.",
        "requirements": ["Figma", "Adobe XD", "User Research", "Wireframing", "Prototyping", "Design Systems", "UI Design", "Information Architecture", "HTML5", "CSS3"],
        "salary_range": "$95,000 - $125,000"
    }
]

def seed_database():
    # 1. Initialize SQLite Database tables
    logger.info("Initializing SQLite database tables...")
    init_db()
    
    # 2. Setup ChromaDB Persistent Client & Collection using Sentence Transformers
    logger.info("Initializing ChromaDB client...")
    CHROMA_SUCCESS = False
    collection = None
    
    try:
        import chromadb
        from chromadb.utils import embedding_functions
        
        chroma_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "chroma_db")
        os.makedirs(chroma_path, exist_ok=True)
        
        # Load Sentence Transformers embedding function
        logger.info("Configuring SentenceTransformerEmbeddingFunction (all-MiniLM-L6-v2)...")
        emb_fn = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")
        
        client = chromadb.PersistentClient(path=chroma_path)
        collection = client.get_or_create_collection(
            name="skilltwin_jobs",
            embedding_function=emb_fn,
            metadata={"hnsw:space": "cosine"}
        )
        CHROMA_SUCCESS = True
        logger.info("ChromaDB persistent collection created successfully.")
    except Exception as e:
        logger.error(f"ChromaDB connection or Sentence Transformer load failed: {e}")
        logger.warning("Database seeding will continue with SQLite entries only.")

    # 3. Seed SQLite tables
    import bcrypt
    from app.models import User, CareerTwin
    with Session(engine) as session:
        # Check if default test user exists
        user_stmt = select(User).where(User.email == "test@example.com")
        existing_user = session.exec(user_stmt).first()
        if not existing_user:
            logger.info("Seeding default test user (test@example.com)...")
            hashed_pwd = bcrypt.hashpw("password123".encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
            db_user = User(
                email="test@example.com",
                hashed_password=hashed_pwd,
                full_name="Test User"
            )
            session.add(db_user)
            session.commit()
            session.refresh(db_user)
            
            # Create pre-populated Career Twin
            db_twin = CareerTwin(
                user_id=db_user.id,
                job_title="Frontend Engineer",
                target_role="Frontend Engineer",
                experience_level="Mid Level",
                bio="Passionate frontend developer focused on high-fidelity user interfaces, animations, and React application design.",
                skills=["React", "JavaScript", "HTML5", "CSS3", "Tailwind CSS", "Framer Motion", "TypeScript", "Next.js", "Git"],
                strengths=["Component Design", "UI/UX Fidelity", "Interactive Animations"],
                weaknesses=["Backend Architecture", "Docker Deployment"]
            )
            session.add(db_twin)
            session.commit()
            logger.info("Default test user and CareerTwin profile seeded successfully!")

        for job_data in SAMPLE_JOBS:
            # Check if job already seeded
            statement = select(JobListing).where(
                JobListing.title == job_data["title"],
                JobListing.company == job_data["company"]
            )
            existing_job = session.exec(statement).first()
            
            if not existing_job:
                logger.info(f"Seeding SQL entry: {job_data['title']} at {job_data['company']}...")
                db_job = JobListing(
                    title=job_data["title"],
                    company=job_data["company"],
                    location=job_data["location"],
                    description=job_data["description"],
                    requirements=job_data["requirements"],
                    salary_range=job_data["salary_range"]
                )
                session.add(db_job)
                session.commit()
                session.refresh(db_job)
                
                # 4. Upsert into ChromaDB
                if CHROMA_SUCCESS and collection is not None:
                    try:
                        logger.info(f"Indexing in ChromaDB: Job ID {db_job.id}...")
                        req_text = " ".join(db_job.requirements)
                        document_content = f"{db_job.title}. {db_job.description}. Key Skills: {req_text}"
                        
                        collection.upsert(
                            ids=[str(db_job.id)],
                            documents=[document_content],
                            metadatas=[{"title": db_job.title, "company": db_job.company, "job_id": db_job.id}]
                        )
                    except Exception as ve:
                        logger.error(f"ChromaDB indexing error for job {db_job.id}: {ve}")
            else:
                logger.info(f"Job already seeded: {job_data['title']} at {job_data['company']}. Updating ChromaDB index...")
                # Ensure it's indexed in vector DB even if already in SQL
                if CHROMA_SUCCESS and collection is not None:
                    try:
                        req_text = " ".join(existing_job.requirements)
                        document_content = f"{existing_job.title}. {existing_job.description}. Key Skills: {req_text}"
                        
                        collection.upsert(
                            ids=[str(existing_job.id)],
                            documents=[document_content],
                            metadatas=[{"title": existing_job.title, "company": existing_job.company, "job_id": existing_job.id}]
                        )
                    except Exception as ve:
                        logger.error(f"ChromaDB indexing fallback error for job {existing_job.id}: {ve}")

    logger.info("Database seeding successfully completed!")

if __name__ == "__main__":
    seed_database()
