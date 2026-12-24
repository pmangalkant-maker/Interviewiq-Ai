# Architecture Overview

InterviewIQ AI separates session orchestration, rubric arithmetic, persistence, and AI provider calls into independent backend modules.

## Request Flow

```
Candidate Browser (React + Vite + Tailwind + Zustand + Axios)
  │
  ▼
Express REST API (Helmet, CORS, Rate Limiters, Zod Validation)
  ├── Auth Middleware (JWT Bearer or HttpOnly Partitioned Cookie + Role Check)
  ├── Services
  │     ├── authService (bcrypt, JWT, reset tokens, first-run admin claim)
  │     ├── resumeService (PDF magic-byte check, unpdf text extraction)
  │     ├── interviewService (state machine, ownership checks, orchestration)
  │     └── analyticsService (real aggregations across stored reports)
  ├── AI Provider Layer
  │     ├── GeminiProvider (@google/genai Interactions API)
  │     └── OpenAICompatibleProvider (OpenAI / Groq)
  └── Repository Layer
        ├── MongoDB / Mongoose (when MONGODB_URI is set)
        └── Local Persistent JSON Store (.data/interviewiq-db.json fallback)
```

## Interview State Machine

```
created -> in_progress -> paused -> in_progress -> completed -> report_generated
               └── abandoned -> report_generated
```

Completed and `report_generated` sessions cannot accept new answers or revert to `in_progress`.
