# 🚀 SkillClash AI

### Adaptive Career Onboarding Engine

*Built for ARTPARK × IISc CodeForge Hackathon 2025*

---

## 📌 Overview

SkillClash AI is an AI-powered platform that creates personalized learning roadmaps for every individual.

Traditional onboarding programs are static and inefficient. SkillClash adapts to each user's existing skills and target role, generating a dependency-aware roadmap with AI-powered recommendations and real learning resources.

---

## ✨ Features

### 📄 Intelligent Resume Parsing

* PDF resume extraction using **pdfplumber**
* Groq Llama 3.1 powered skill extraction
* Skill normalization and alias resolution

### 🎯 Deterministic Skill Gap Engine

* Weighted gap scoring
* Missing, Weak, and Satisfied skill classification
* Role readiness percentage

### 🕸 Graph-Based Roadmap Generator

* Built using **NetworkX**
* Dependency-aware learning order
* Topological sorting of skills
* Week estimation for each learning stage

### 🤖 Multi-Agent AI System

Using **CrewAI**, SkillClash employs:

* Skill Analyst Agent
* Course Scout Agent
* Schedule Builder Agent
* Career Coach Agent

### 📚 Course Recommendations

* YouTube Data API integration
* Curated fallback catalog
* Direct links and thumbnails

### 🏢 Company & Employee Management

* Company registration
* Invite-based onboarding
* Role-based access control
* Workforce analytics dashboard

### 📊 Interactive Dashboard

* Radar charts
* Progress tracking
* Readiness meter
* AI chat assistant
* Dark mode UI

---

# 🏗 Tech Stack

| Layer                 | Technology          |
| --------------------- | ------------------- |
| Backend               | FastAPI             |
| Database              | PostgreSQL          |
| ORM                   | SQLAlchemy          |
| Password Security     | bcrypt              |
| LLM                   | Groq Llama 3.1      |
| Multi-Agent Framework | CrewAI              |
| Graph Algorithms      | NetworkX            |
| Resume Parsing        | pdfplumber          |
| Course Search         | YouTube Data API v3 |
| Frontend              | React + Vite        |
| Charts                | Recharts            |
| HTTP Client           | Axios               |
| Deployment            | Render + Netlify    |

---

# 📂 Project Structure

```text
backend/
├── main.py
├── config.py
├── database.py
├── models.py
├── schemas.py
├── routes/
└── services/

frontend/
├── src/
│   ├── api/
│   ├── auth/
│   ├── components/
│   └── pages/
```

---

# ⚙️ Installation

## Backend Setup

```bash
cd backend

python -m venv venv

venv\Scripts\activate

pip install -r requirements.txt

uvicorn main:app --reload
```

Backend available at:

```text
http://localhost:8000
```

Swagger Docs:

```text
http://localhost:8000/docs
```

---

## Frontend Setup

```bash
cd frontend

npm install

npm run dev
```

Frontend available at:

```text
http://localhost:5173
```

---

# 🔑 Environment Variables

Create a `.env` file inside the backend directory:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/skillforge

GROQ_API_KEY=your_groq_api_key

YOUTUBE_API_KEY=your_youtube_api_key
```

Frontend `.env.local`

```env
VITE_API_URL=http://localhost:8000
```

---

# 📊 Core Capabilities

✅ Resume Analysis

✅ Skill Extraction

✅ Skill Gap Detection

✅ Personalized Learning Paths

✅ Graph-Based Dependency Ordering

✅ AI Multi-Agent Planning

✅ YouTube Course Recommendations

✅ Company Analytics

✅ Employee Management

---

# 📡 API Endpoints

### Authentication

* `POST /users/register`
* `POST /users/login`
* `POST /company/register`
* `POST /company/login`

### Resume

* `POST /resume/upload`
* `GET /resume/user/{id}`

### Jobs

* `POST /job/upload`
* `POST /job/upload-text`
* `GET /job/company/{id}`

### Roadmaps

* `POST /roadmap/generate`
* `GET /roadmap/{id}/full`

### Analytics

* `GET /analytics/company/{id}`

### Courses

* `GET /courses/recommend/{id}`
* `POST /courses/agent-plan/{id}`

### Chat

* `POST /chat/analyze`

---

# 🚀 Deployment

### Backend

* Render

### Frontend

* Netlify

---

### ⭐ If you found this project interesting, consider giving it a star!
