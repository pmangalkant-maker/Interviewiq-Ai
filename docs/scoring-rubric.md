# Scoring Rubric

Each candidate answer is scored independently across five criteria on a `0–10` scale:

| Criterion | Technical | Coding | Behavioral | HR |
|---|---:|---:|---:|---:|
| Technical correctness | 40% | 40% | 10% | 15% |
| Conceptual depth | 20% | 15% | 20% | 20% |
| Problem solving | 20% | 25% | 25% | 20% |
| Clarity | 10% | 10% | 20% | 25% |
| Answer structure | 10% | 10% | 25% | 20% |

Application code (`server/src/utils/scoring.ts`) computes all weighted sums, topic averages, and recurring concept counts deterministically rather than trusting LLM arithmetic. Scores represent educational practice feedback—never hiring decisions.
