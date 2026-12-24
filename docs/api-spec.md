# REST API Specification

Base URL: `/api`

## Authentication
- `POST /auth/register` — Create candidate account, returns user + JWT
- `POST /auth/login` — Authenticate with email/password, sets HttpOnly cookie & returns JWT
- `POST /auth/logout` — Clear session cookie
- `GET /auth/me` — Current authenticated user profile
- `POST /auth/forgot-password` — Generate one-time password reset token
- `POST /auth/reset-password` — Reset password using valid token
- `POST /auth/change-password` — Change password (authenticated)

## Profile & Privacy
- `GET /users/profile` — Fetch current user profile
- `PATCH /users/profile` — Update profile fields
- `POST /users/resume` — Upload & parse PDF resume (requires consent, <=5 MB)
- `DELETE /users/resume` — Delete stored resume extract
- `DELETE /users/data` — Delete all interviews, answers, reports, and resume for user

## Interviews (Strict Ownership Enforced)
- `GET /interviews/templates` — List curated templates
- `POST /interviews/start` — Create interview session & generate opening question
- `GET /interviews` — List caller's interview sessions
- `GET /interviews/:id` — Fetch session state, questions, and answers
- `POST /interviews/:id/answer` — Submit answer & run rubric evaluation
- `POST /interviews/:id/next-question` — Generate next question or contextual follow-up
- `PATCH /interviews/:id/state` — Pause, resume, or end session (`pause | resume | abandon`)
- `POST /interviews/:id/complete` — Generate deterministic aggregate + AI performance report
- `GET /interviews/:id/report` — Retrieve generated report
- `DELETE /interviews/:id` — Delete owned session cascade

## Analytics
- `GET /analytics/overview` — Candidate KPIs & recent sessions
- `GET /analytics/progress` — Timeline and interview-type averages
- `GET /analytics/skills` — Topic averages, strengths, weak areas, frequent gaps

## Admin (`role === 'admin'`, except bootstrap)
- `GET /admin/bootstrap-status` — Check whether first-run claim is available
- `POST /admin/claim` — Claim initial admin access (locked once claimed or governed by `ADMIN_PASSCODE`)
- `GET /admin/users` — List users with session counts
- `GET /admin/analytics` — Platform aggregate analytics
- `GET / POST / PATCH /:id / DELETE /:id /admin/questions` — Question Bank CRUD
- `GET / POST / PATCH /:id / DELETE /:id /admin/templates` — Interview Templates CRUD
