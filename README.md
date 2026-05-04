# AI-First CRM – HCP Module

A CRM system built for pharmaceutical field reps to log and manage interactions with Healthcare Professionals (HCPs). The app provides two ways to log interactions — a traditional structured form and a conversational AI chat powered by a LangGraph agent.

## Tech Stack

- **Frontend:** React 18, Redux Toolkit, Vite
- **Backend:** Python, FastAPI
- **AI Agent:** LangGraph (ReAct pattern) + Groq (gemma2-9b-it)
- **Database:** PostgreSQL (async via SQLAlchemy)
- **Font:** Google Inter

## Project Structure

```
├── backend/
│   ├── main.py              # FastAPI app entry point
│   ├── database.py          # SQLAlchemy async engine config
│   ├── models.py            # ORM models
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── crud.py              # DB operations + seed data
│   ├── routes/
│   │   ├── hcps.py          # /api/hcps endpoints
│   │   ├── interactions.py  # /api/interactions endpoints
│   │   └── agent.py         # /api/agent/chat endpoint
│   └── agent/
│       ├── graph.py         # LangGraph StateGraph
│       ├── state.py         # Agent state type
│       └── tools.py         # 5 LangGraph tools
├── frontend/
│   └── src/
│       ├── components/      # React components
│       ├── store/           # Redux slices
│       ├── services/        # API client
│       └── index.css        # Global styles
└── README.md
```

## LangGraph Agent – Tools

The agent uses a ReAct loop with Groq's `gemma2-9b-it` model and has 5 tools:

| Tool | What it does |
|------|-------------|
| `log_interaction` | Parses a natural-language description, extracts entities (HCP name, topics, sentiment, etc.), and saves the interaction to the DB. |
| `edit_interaction` | Updates specific fields on a previously logged interaction by ID. |
| `search_hcp` | Looks up HCPs by name, specialty, or institution. |
| `get_interaction_history` | Pulls past interactions for a given HCP so the rep has context before a meeting. |
| `suggest_follow_ups` | Analyzes the interaction and generates context-aware follow-up action items (saved to DB). |

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- PostgreSQL running locally
- A Groq API key ([console.groq.com](https://console.groq.com))

### 1. Create the database

```sql
CREATE DATABASE crm_hcp;
```

### 2. Backend

```bash
cd backend

# create & activate a virtualenv
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS / Linux

pip install -r requirements.txt

# set your credentials
cp .env.example .env
# then open .env and paste your GROQ_API_KEY

python main.py
# → http://localhost:8000
```

The server auto-creates tables and seeds demo data (8 HCPs, 5 materials, 5 samples) on first run.

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

## API Overview

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/hcps` | List / search HCPs |
| POST | `/api/hcps` | Create HCP |
| GET | `/api/interactions` | List interactions |
| POST | `/api/interactions` | Create interaction |
| PUT | `/api/interactions/:id` | Update interaction |
| DELETE | `/api/interactions/:id` | Delete interaction |
| POST | `/api/agent/chat` | Send message to LangGraph agent |
| GET | `/api/agent/tools` | List available agent tools |

## Quick Demo (Chat)

Type something like this in the AI chat panel:

> Met Dr. Sharma at Apollo Hospitals today. Discussed OncoBoost Phase III data — he was very receptive. Shared the clinical PDF and gave him a 50mg sample pack. He wants a follow-up in 2 weeks.

The agent will extract entities, log the interaction, and suggest follow-ups automatically.
