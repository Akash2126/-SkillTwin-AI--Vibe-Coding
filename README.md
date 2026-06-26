# SkillTwin AI — AI-Powered Career Intelligence Platform

SkillTwin AI is a startup-grade, interactive platform that creates a **"Digital Career Twin"** for every user. By analyzing uploaded resume PDFs, projects, certifications, and career targets, the system provides real-time job matching scores, skill gap visualization, personalized learning roadmaps, and custom AI consulting.

---

## 🚀 Key Features

- **Digital Twin Dashboard**: Evaluates career readiness scores using Recharts competency radars and metrics.
- **AI-Guided Resume Analysis**: Drag-and-drop PDF parsing driven by PyMuPDF and schema-guided Gemini extraction.
- **Job Match Engine**: Performs vector database query alignment using Scikit-learn and Sentence Transformers.
- **Interactive Learning Roadmap**: Custom 5-phase course syllabus timeline compiled by Gemini.
- **Gemini Streaming AI Coach**: Multi-turn chat consultant delivering stream-by-stream advice with terminal blink cursor states.
- **AI Interview Prep Flashcards**: 3D rotation cards tracking self-scores and supporting verbal answer evaluations.
- **Onboarding Wizard**: Confetti-boosted onboarding journey ensuring zero data flash and auto theme preservation.
- **Light & Dark Mode**: Persistent theme settings configured using CSS custom properties with smooth transitions.

---

## 🛠️ Technology Stack

- **Backend**: FastAPI, SQLModel (SQLite), PyMuPDF (`fitz`), Sentence Transformers, ChromaDB, PyJWT, Google Generative AI SDK.
- **Frontend**: React + Vite, Tailwind CSS v4, Framer Motion, Recharts, Axios, react-hot-toast.
- **LLM Engine**: Gemini 1.5 Flash (with offline mock simulation logic for local offline development).

---

## 📂 Folder Structure

```
SkillTwin-AI/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application entrypoint
│   │   ├── config.py            # JWT and Gemini configurations
│   │   ├── auth.py              # Security credentials and password hashing
│   │   ├── database.py          # SQLModel engine initialization
│   │   ├── models.py            # SQLite database schemas
│   │   ├── routers/             # API routes (Auth, Resume, Twin, Jobs, Coach, etc.)
│   │   └── services/            # Core processing logic (Gemini, ChromaDB, Parser, ML)
│   ├── requirements.txt         # Backend Python packages
│   └── setup_db.py              # SQLite seeding script
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable layouts and custom UI modules
│   │   ├── pages/               # Functional pages (Dashboard, Resume, Roadmap, Prep, etc.)
│   │   ├── services/            # Axios API configure interceptors
│   │   ├── App.jsx              # Main routing and transition controls
│   │   └── index.css            # Tailwind configuration and keyframe styles
│   ├── package.json             # Frontend packages
│   └── index.html               # Entry HTML with OG meta headers
└── README.md
```

---

## ⚙️ Setup & Installation

### 1. Backend Setup

Navigate to the `backend` directory, create a virtual environment, install the dependencies, and configure environment variables.

```bash
# Navigate to backend
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
.\venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install requirements
pip install -r requirements.txt
```

Create a `.env` file in the `backend/` directory:

```env
DATABASE_URL=sqlite:///./skilltwin.db
GEMINI_API_KEY=YOUR_GEMINI_API_KEY_HERE
JWT_SECRET=super-secret-skilltwin-key-change-in-production
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080
```

> [!NOTE]
> If `GEMINI_API_KEY` is omitted, the platform automatically activates mock offline mode. You can still test the platform's features (resume parsing, matching, chat sessions, interview card rates) completely offline!

### 2. Database Seeding

Run the database setup script to compile SQLite tables and seed ChromaDB vector listings with 10 startup job profiles:

```bash
python setup_db.py
```

### 3. Frontend Setup

Navigate to the `frontend` directory, install packages, and set up Vite:

```bash
# Navigate to frontend
cd ../frontend

# Install node dependencies
npm install
```

---

## 🖥️ Running the Application

### 1. Launch FastAPI Server

From the `backend` folder (with active virtual environment):

```bash
uvicorn app.main:app --reload --port 8000
```

### 2. Launch Vite Client

From the `frontend` folder:

```bash
npm run dev
```

Open your browser and navigate to `http://localhost:3000` (or the port specified by Vite) to explore SkillTwin AI!

---

## 📸 Screenshots & Visuals

- **Digital Career Twin Dashboard**:
-<img width="1915" height="915" alt="image" src="https://github.com/user-attachments/assets/0e922b1a-5dfa-4225-8d08-1a458b4ccc18" />
- **AI Coach Streaming Session**:
- <img width="1919" height="917" alt="image" src="https://github.com/user-attachments/assets/df8e8d13-ca7c-4b3b-9627-a339526e014c" />

- **3D Interview Prep Flashcards**:
<img width="751" height="598" alt="image" src="https://github.com/user-attachments/assets/3634e673-34ee-478a-a752-206a89d83400" />

  
