# AI Assessment Platform

Production-ready AI-powered coding assessment platform with multi-agent architecture.

## Tech Stack
- **Backend**: Python 3.11, FastAPI, LangChain, PostgreSQL, SQLAlchemy, Alembic
- **AI**: Multi-agent (Gemini) — Question Gen, Test Case Gen, Code Eval, Code Quality, Difficulty Adaptation
- **Frontend**: Next.js 14, Tailwind CSS, Monaco Editor
- **Code Execution**: Judge0 API / Docker sandbox
- **Auth**: JWT (access + refresh tokens), RBAC (admin/user)

## Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# 1. Copy env file and fill in your keys
cp backend/.env.example backend/.env

# Required values to set in backend/.env:
#   SECRET_KEY   — run: python -c "import secrets; print(secrets.token_hex(32))"
#   GEMINI_API_KEY  — from https://aistudio.google.com/
#   JUDGE0_API_KEY  — from https://rapidapi.com/judge0-official/api/judge0-ce

# 2. Start all services (DB + migrate + API + frontend)
docker-compose up -d

# 3. Create admin user
docker-compose exec api python scripts/create_admin.py \
  --email admin@example.com --password AdminPass1

# 4. Open
#   Frontend:  http://localhost:3000
#   API docs:  http://localhost:8080/api/docs
```

### Option 2: Manual Setup

#### Backend
```bash
cd backend

python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Linux/Mac

pip install -r requirements.txt
cp .env.example .env         # fill in SECRET_KEY, DATABASE_URL, GEMINI_API_KEY

# Run migrations
alembic upgrade head

# Create admin user
python scripts/create_admin.py --email admin@example.com --password AdminPass1

# Start server (port 8080)
python main.py
```

#### Frontend
```bash
cd frontend
npm install
# .env.local already has: NEXT_PUBLIC_API_URL=http://localhost:8080
npm run dev    # starts on port 3000
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | ✅ | JWT signing key — `python -c "import secrets; print(secrets.token_hex(32))"` |
| `DATABASE_URL` | ✅ | PostgreSQL URL e.g. `postgresql://postgres:postgres@localhost:5432/ai_assessment` |
| `GEMINI_API_KEY` | ✅ | Google Gemini API key from https://aistudio.google.com/ |
| `JUDGE0_API_KEY` | ⚠️ | RapidAPI key for Judge0 (or set `USE_DOCKER_COMPILER=true`) |
| `JUDGE0_API_URL` | ⚠️ | Default: `https://judge0-ce.p.rapidapi.com` |
| `USE_DOCKER_COMPILER` | Optional | `true` to use local Docker sandbox instead of Judge0 |
| `CODE_EXECUTION_TIMEOUT` | Optional | Seconds per test case (default: `10`) |
| `LLM_MODEL` | Optional | Gemini model (default: `gemini-1.5-flash`) |
| `LLM_TEMPERATURE` | Optional | LLM temperature (default: `0.3`) |
| `RATE_LIMIT_PER_MINUTE` | Optional | API rate limit (default: `30`) |
| `ALLOWED_ORIGINS` | Optional | CORS origins (default: `["http://localhost:3000"]`) |

## API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | — | Register user |
| POST | `/api/v1/auth/login` | — | Login, get JWT tokens |
| POST | `/api/v1/auth/refresh` | — | Refresh access token |
| GET  | `/api/v1/auth/me` | User | Current user info |
| POST | `/api/v1/test/start` | User | Start test (AI generates 3 questions) |
| GET  | `/api/v1/test/active` | User | Get active test |
| POST | `/api/v1/test/run` | User | Run code against sample cases |
| POST | `/api/v1/test/submit` | User | Submit code — runs all cases + AI report |
| POST | `/api/v1/test/finish` | User | Finish test |
| GET  | `/api/v1/report/{test_id}` | User | Get test report |
| GET  | `/api/v1/report/admin/all` | Admin | All reports |
| POST | `/api/v1/issues/` | User | Raise issue |
| GET  | `/api/v1/issues/my` | User | My issues |
| GET  | `/api/v1/issues/admin/all` | Admin | All issues |
| PATCH| `/api/v1/issues/admin/{id}` | Admin | Resolve/reject issue |
| GET  | `/api/v1/admin/stats` | Admin | Dashboard stats |
| GET  | `/api/v1/admin/users` | Admin | All users |
| GET  | `/api/v1/admin/submissions` | Admin | All submissions |
| GET  | `/api/v1/health` | — | Health check |

## Pages

| Route | Description |
|---|---|
| `/login` | Sign in |
| `/register` | Create account |
| `/dashboard` | Configure and start new assessment |
| `/test?id=...` | Coding test — Monaco editor, timer, run/submit/finish |
| `/report?id=...` | AI-powered report with feedback, quality scores, solution |
| `/issues` | Raise and track issues |
| `/admin` | Admin dashboard — stats, users, submissions, issue management |

## Multi-Agent Architecture

```
POST /test/start
  └─ QuestionGenerationAgent     → 3 DSA questions (Gemini)
  └─ TestCaseGenerationAgent ×3  → sample/hidden/edge/large cases (concurrent)

POST /test/submit
  └─ ExecutionService            → runs code via Judge0 / Docker sandbox
  └─ CodeEvaluationAgent  ┐      → mistakes, fixes, complexity (concurrent)
  └─ CodeQualityAgent     ┘      → 9-category scoring, grade A-F
```

## Build Phases
- **Phase 1** ✅ — Project structure, config, DB models, auth, Alembic migrations
- **Phase 2** ✅ — 5 AI agents + orchestrator (LangChain + Gemini)
- **Phase 3** ✅ — Code execution sandbox (Judge0 + Docker), all API routes
- **Phase 4** ✅ — Frontend (Next.js 14, Tailwind, Monaco editor, all pages)
- **Phase 5** ✅ — Integration fixes, Docker polish, admin seed script, production config
