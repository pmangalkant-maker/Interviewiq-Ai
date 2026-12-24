import { extractText } from 'unpdf';
import { ApiError } from '../utils/ApiError.ts';
import type { ResumeSummary } from '../types/domain.ts';

const PDF_MAGIC = Buffer.from('%PDF-');
const MAX_TEXT_LENGTH = 24000;

const KNOWN_SKILL_KEYWORDS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Angular', 'HTML', 'CSS', 'Tailwind',
  'Node.js', 'Express', 'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring Boot',
  'C++', 'C#', 'Go', 'Rust', 'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Mongoose', 'Redis',
  'GraphQL', 'REST', 'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'Git', 'Linux',
  'TensorFlow', 'PyTorch', 'Scikit-learn', 'Pandas', 'NumPy', 'NLP', 'Machine Learning',
  'Deep Learning', 'Data Structures', 'Algorithms', 'System Design', 'Jest', 'Vitest',
  'Playwright', 'CI/CD', 'JWT', 'OAuth', 'WebSockets', 'Prisma', 'Drizzle', 'Power BI', 'Tableau',
];

function extractHighlights(text: string): ResumeSummary['highlights'] {
  const lower = text.toLowerCase();
  const skills = KNOWN_SKILL_KEYWORDS.filter((kw) => {
    const k = kw.toLowerCase();
    return lower.includes(k);
  }).slice(0, 18);

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 6 && l.length <= 160);

  const collectSection = (headingPattern: RegExp, limit: number): string[] => {
    const results: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      if (headingPattern.test(lines[i])) {
        for (let j = i + 1; j < Math.min(i + 8, lines.length); j++) {
          if (/^(skills|education|projects|experience|certifications|summary|awards)\b/i.test(lines[j])) {
            break;
          }
          results.push(lines[j]);
          if (results.length >= limit) break;
        }
        if (results.length >= limit) break;
      }
    }
    return results;
  };

  return {
    skills,
    projects: collectSection(/\bprojects?\b/i, 4),
    experience: collectSection(/\b(experience|internship|work history)\b/i, 4),
    education: collectSection(/\beducation\b/i, 3),
  };
}

export const resumeService = {
  async parsePdfBuffer(buffer: Buffer, originalName: string): Promise<ResumeSummary> {
    if (!buffer || buffer.length < 10) {
      throw new ApiError(400, 'Uploaded PDF file is empty.', 'INVALID_PDF');
    }

    if (!buffer.subarray(0, 5).equals(PDF_MAGIC)) {
      throw new ApiError(
        400,
        'The uploaded file is not a valid PDF document.',
        'INVALID_PDF_MAGIC'
      );
    }

    const safeFileName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'resume.pdf';

    let extractedText = '';
    try {
      const uint8 = new Uint8Array(buffer);
      const parsed = await extractText(uint8, { mergePages: true });
      extractedText = (Array.isArray(parsed.text) ? parsed.text.join('\n') : parsed.text || '')
        .replace(/\u0000/g, '')
        .replace(/[ \t]+/g, ' ')
        .trim();
    } catch {
      throw new ApiError(
        422,
        'Could not parse text from this PDF. Please upload a text-selectable PDF (not a scanned image).',
        'PDF_PARSE_FAILED'
      );
    }

    if (extractedText.length < 40) {
      throw new ApiError(
        422,
        'Very little text was found in this PDF. Ensure your resume contains selectable text rather than only images.',
        'PDF_EMPTY_TEXT'
      );
    }

    const clipped = extractedText.slice(0, MAX_TEXT_LENGTH);
    return {
      fileName: safeFileName,
      uploadedAt: new Date().toISOString(),
      charCount: clipped.length,
      extractedText: clipped,
      highlights: extractHighlights(clipped),
    };
  },
};
