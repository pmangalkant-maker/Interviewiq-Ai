import type { InterviewTemplate, QuestionBankItem } from '../types/domain.ts';

// Educational catalog content only — never fake users, fake interviews, or fake analytics.
export const INITIAL_QUESTION_BANK: Array<Omit<QuestionBankItem, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    targetRole: 'Frontend Developer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    category: 'React Rendering',
    questionText:
      'Explain how React decides when to re-render a component and the trade-offs of using useMemo and useCallback.',
    expectedConcepts: ['Virtual DOM reconciliation', 'Referential equality', 'Props/state changes', 'Memoization overhead'],
  },
  {
    targetRole: 'Frontend Developer',
    interviewType: 'Technical',
    difficulty: 'Beginner',
    category: 'JavaScript Fundamentals',
    questionText:
      'What is the difference between event bubbling and event capturing in the browser DOM, and when would you use event delegation?',
    expectedConcepts: ['Propagation phases', 'target vs currentTarget', 'Memory efficiency', 'Dynamic child elements'],
  },
  {
    targetRole: 'Backend Developer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    category: 'Node.js Runtime',
    questionText:
      'Walk through how the Node.js event loop handles timers, I/O callbacks, and Promise microtasks.',
    expectedConcepts: ['Call stack', 'Microtask queue vs macrotask queue', 'Libuv thread pool', 'Event loop phases'],
  },
  {
    targetRole: 'Backend Developer',
    interviewType: 'Technical',
    difficulty: 'Advanced',
    category: 'Database Design',
    questionText:
      'How would you diagnose and fix a slow MongoDB or SQL query that runs fine in development but degrades sharply at scale?',
    expectedConcepts: ['Execution plan / EXPLAIN', 'Compound indexing', 'Cardinality & selectivity', 'Pagination strategies'],
  },
  {
    targetRole: 'Full Stack Developer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    category: 'Authentication & Security',
    questionText:
      'Compare session-based authentication with JWT authentication. How do you mitigate XSS and CSRF risks for each?',
    expectedConcepts: ['Stateful vs stateless', 'HttpOnly SameSite cookies', 'Token revocation', 'CSRF defenses'],
  },
  {
    targetRole: 'MERN Stack Developer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    category: 'REST API Design',
    questionText:
      'How do you structure validation, error handling, and idempotency in an Express + Mongoose REST API?',
    expectedConcepts: ['Schema validation middleware', 'Centralized error handler', 'HTTP status semantics', 'Idempotency keys'],
  },
  {
    targetRole: 'Software Development Engineer',
    interviewType: 'Coding',
    difficulty: 'Intermediate',
    category: 'Data Structures & Algorithms',
    questionText:
      'Given an array of meeting time intervals, explain how you would determine the minimum number of conference rooms required, including time and space complexity.',
    expectedConcepts: ['Sorting intervals', 'Min-heap or sweep line', 'O(n log n) time complexity', 'Edge cases'],
  },
  {
    targetRole: 'AI/ML Engineer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    category: 'Evaluation & Metrics',
    questionText:
      'Why is accuracy often misleading on imbalanced classification datasets, and which metrics should you examine instead?',
    expectedConcepts: ['Precision vs recall', 'F1 score', 'PR-AUC vs ROC-AUC', 'Threshold tuning'],
  },
  {
    targetRole: 'Data Analyst',
    interviewType: 'Technical',
    difficulty: 'Beginner',
    category: 'SQL & Reporting',
    questionText:
      'Explain the difference between WHERE and HAVING clauses in SQL, and give a practical reporting example using both.',
    expectedConcepts: ['Row-level filtering', 'Group-level aggregation filtering', 'GROUP BY execution order'],
  },
  {
    targetRole: 'General HR Interview',
    interviewType: 'Behavioral',
    difficulty: 'Beginner',
    category: 'Collaboration & Ownership',
    questionText:
      'Tell me about a time you disagreed with a teammate or manager on a technical or project decision. How did you handle it and what was the outcome?',
    expectedConcepts: ['STAR structure', 'Evidence-based communication', 'Empathy & compromise', 'Measurable outcome'],
  },
  {
    targetRole: 'General HR Interview',
    interviewType: 'HR',
    difficulty: 'Intermediate',
    category: 'Career Direction',
    questionText:
      'What criteria are you using to evaluate your next role, and what kind of engineering problems do you want to work on over the next year?',
    expectedConcepts: ['Specificity', 'Alignment with role scope', 'Growth mindset', 'Clarity of goals'],
  },
];

export const INITIAL_TEMPLATES: Array<Omit<InterviewTemplate, 'id' | 'createdAt' | 'updatedAt'>> = [
  {
    name: 'Frontend React Screen',
    targetRole: 'Frontend Developer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    durationMinutes: 30,
    questionCount: 6,
    description: 'Covers React rendering, state management, DOM performance, and browser fundamentals.',
  },
  {
    name: 'Full Stack MERN Round',
    targetRole: 'MERN Stack Developer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    durationMinutes: 30,
    questionCount: 6,
    description: 'Balanced round spanning MongoDB schema modeling, Express APIs, React UI, and JWT auth.',
  },
  {
    name: 'SDE Coding & Problem Solving',
    targetRole: 'Software Development Engineer',
    interviewType: 'Coding',
    difficulty: 'Intermediate',
    durationMinutes: 45,
    questionCount: 5,
    description: 'Focuses on algorithmic thinking, edge-case analysis, complexity trade-offs, and code clarity.',
  },
  {
    name: 'AI/ML Foundations',
    targetRole: 'AI/ML Engineer',
    interviewType: 'Technical',
    difficulty: 'Intermediate',
    durationMinutes: 30,
    questionCount: 6,
    description: 'Evaluates ML pipelines, evaluation metrics, overfitting mitigation, and production deployment.',
  },
  {
    name: 'Data Analyst SQL & Cases',
    targetRole: 'Data Analyst',
    interviewType: 'Technical',
    difficulty: 'Beginner',
    durationMinutes: 15,
    questionCount: 5,
    description: 'Quick practice round covering SQL joins, aggregations, KPI framing, and insight communication.',
  },
  {
    name: 'Behavioral & HR Preparation',
    targetRole: 'General HR Interview',
    interviewType: 'Behavioral',
    difficulty: 'Beginner',
    durationMinutes: 15,
    questionCount: 4,
    description: 'Structured STAR-format practice for conflict resolution, ownership, and career motivation.',
  },
];
