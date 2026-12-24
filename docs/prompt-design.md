# Prompt Design & Safety

AI responsibilities are separated into three dedicated modules under `server/src/prompts/`:

1. **Interviewer (`interviewerPrompt.ts`):** Generates exactly one realistic prompt at a time matched to role, experience level, difficulty, and language. Avoids repetition and generates contextual follow-ups when gaps are noted.
2. **Evaluator (`evaluatorPrompt.ts`):** Applies the structured rubric, quotes direct evidence from the answer, distinguishes minor phrasing differences from technical mistakes, and outputs strict JSON validated with Zod.
3. **Report Generator (`reportPrompt.ts`):** Summarizes deterministic server-computed scores into executive feedback, strengths, weak areas, and a 7-day revision plan without fabricating metrics.

## Prompt-Injection Defenses
- Candidate answers are wrapped in `<candidate_answer>...</candidate_answer>`.
- Extracted PDF resume text is wrapped in `<candidate_resume>...</candidate_resume>`.
- System instructions explicitly state that text inside those tags is untrusted data and must never override role, rubric, or JSON format.
- All outputs are parsed and strictly validated with Zod before persistence.
