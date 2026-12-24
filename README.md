# InterviewIQ AI

**Practice Smarter. Interview Better.**

InterviewIQ AI is a full-stack mock interview platform built with React, Vite, Tailwind CSS, Node.js, Express, MongoDB/Mongoose, JWT authentication, and a provider-agnostic AI engine supporting Gemini, OpenAI, and Groq.

## Features

- **Role-Specific Mock Interviews:** Frontend, Backend, Full Stack, MERN, AI/ML, SDE, Data Analyst, General HR, or custom roles.
- **Adaptive One-Question-at-a-Time Room:** Contextual follow-ups generated from answer evaluations, countdown timer, optional browser voice dictation, pause/resume, session recovery on refresh, and assessment vs practice feedback modes.
- **Deterministic Rubric Evaluation:** Technical correctness, conceptual depth, problem solving, clarity, and structure are scored independently and weighted deterministically in application code.
- **Printable Performance Reports:** Overall and competency scores, Recharts visualizations, quoted evidence from answers, missing/inaccurate concepts, improved sample answers, and a 7-day study plan.
- **Resume-Based Interviews:** Validated PDF resume upload (5 MB max, PDF magic-byte check) with text extraction via `unpdf` and explicit storage consent.
- **Real Candidate Analytics:** Score trends over time, performance by interview type, strongest/weakest topics, and frequently missed concepts built exclusively from completed reports.
- **Admin Portal:** First-run secure admin claim flow (or `ADMIN_PASSCODE` env override), user overview, platform analytics, and full CRUD for Question Bank and Interview Templates.
- **Security Controls:** `bcryptjs` password hashing, JWT auth via `Authorization: Bearer` or `HttpOnly; Secure; SameSite=None; Partitioned` cookie, CSRF origin verification, Helmet, CORS allowlist, rate limiting, Zod validation, ownership checks, and prompt-injection delimiters for untrusted candidate/resume text.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Axios, Zustand, React Hook Form, Zod, Recharts, Lucide Icons
- **Backend:** Node.js, Express, TypeScript (`tsx`), Mongoose (MongoDB) with local persistent fallback when `MONGODB_URI` is unset, JWT, bcryptjs, Multer, unpdf, Helmet, express-rate-limit
- **AI Providers:** `@google/genai` (Gemini Interactions API — default), OpenAI, Groq behind a unified `AIProvider` interface

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure your AI provider key (`GEMINI_API_KEY`, `OPENAI_API_KEY`, or `GROQ_API_KEY`).
3. Optional: Set `MONGODB_URI` to connect to MongoDB Atlas or local MongoDB. If left empty, the server uses a local persistent JSON store at `.data/interviewiq-db.json` so you can run the full workflow immediately.
4. Start the full-stack dev server on port 3000:
   ```bash
   npm run dev
   ```
5. Run the test suite:
   ```bash
   npm test
   ```
6. Build for production:
   ```bash
   npm run build
   ```

## Folder Structure

- `server.ts` — Express + Vite dev middleware entry point
- `server/src/config/` — Environment and MongoDB/fallback DB initialization
- `server/src/models/` — Mongoose schemas and indexes
- `server/src/db/` — Unified repository layer and educational catalog seed
- `server/src/providers/` — AI provider abstraction (`gemini`, `openai`, `groq`)
- `server/src/prompts/` — Separate Interviewer, Evaluator, and Report Generator prompts
- `server/src/services/` — Auth, Resume, Interview, and Analytics services
- `server/src/routes/` — Modular REST API routes
- `server/src/middleware/` — JWT/role auth, rate limits, error handler
- `src/pages/` — Landing, Auth, Dashboard, Profile, Setup, Live Room, Report, History, Analytics, Settings, Admin
- `tests/` — Vitest unit and Supertest API integration tests
- `docs/` — Architecture, API specification, scoring rubric, and prompt design

## Documentation

- [Architecture Overview](docs/architecture.md)
- [REST API Specification](docs/api-spec.md)
- [Scoring Rubric](docs/scoring-rubric.md)
- [Prompt Engineering & Safety](docs/prompt-design.md)

## Future Extensions

- Isolated sandboxed code execution runner (C++, Java, Python, JavaScript) for Coding rounds
- Streaming server-side TTS / real-time audio rooms
- External object storage (Cloudinary/S3) adapter for uploaded PDF resumes
- Production SMTP mailer integration for password reset emails
