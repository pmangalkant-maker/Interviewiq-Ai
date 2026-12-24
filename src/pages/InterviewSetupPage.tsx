import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { AlertBanner, Button, Field, inputClass } from '../components/common/UI';
import { HandwrittenAnnotation, SketchCard } from '../components/sketch/SketchKit';
import { recommendedQuestionsForDuration } from '../utils/format';
import type {
  DifficultyLevel,
  Interview,
  InterviewLanguage,
  InterviewTemplate,
  InterviewType,
} from '../types/api';

const PRESET_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'MERN Stack Developer',
  'AI/ML Engineer',
  'Software Development Engineer',
  'Data Analyst',
  'General HR Interview',
  'Custom',
];

const TYPES: InterviewType[] = ['Technical', 'Coding', 'Behavioral', 'HR'];
const DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
const DURATIONS = [15, 30, 45, 60];
const LANGUAGES: InterviewLanguage[] = ['English', 'Hindi', 'Hinglish'];

export function InterviewSetupPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState(
    PRESET_ROLES.includes(user?.targetRole || '') ? user!.targetRole : 'Full Stack Developer'
  );
  const [customRole, setCustomRole] = useState('');
  const [interviewType, setInterviewType] = useState<InterviewType>('Technical');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [durationMinutes, setDurationMinutes] = useState<number>(30);
  const [questionCount, setQuestionCount] = useState<number>(6);
  const [language, setLanguage] = useState<InterviewLanguage>(
    user?.preferredLanguage || 'English'
  );
  const [resumeBased, setResumeBased] = useState(false);
  const [practiceFeedbackMode, setPracticeFeedbackMode] = useState(false);

  const [templates, setTemplates] = useState<InterviewTemplate[]>([]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ success: true; data: { templates: InterviewTemplate[] } }>('/interviews/templates')
      .then((res) => setTemplates(res.data.data.templates))
      .catch(() => {
        // optional presets
      });
  }, []);

  const effectiveRole = selectedRole === 'Custom' ? customRole.trim() : selectedRole;

  const handleDurationChange = (minutes: number) => {
    setDurationMinutes(minutes);
    setQuestionCount(recommendedQuestionsForDuration(minutes));
  };

  const applyTemplate = (tpl: InterviewTemplate) => {
    if (PRESET_ROLES.includes(tpl.targetRole)) {
      setSelectedRole(tpl.targetRole);
      setCustomRole('');
    } else {
      setSelectedRole('Custom');
      setCustomRole(tpl.targetRole);
    }
    setInterviewType(tpl.interviewType);
    setDifficulty(tpl.difficulty);
    setDurationMinutes(tpl.durationMinutes);
    setQuestionCount(tpl.questionCount);
  };

  const handleStart = async () => {
    setError(null);
    if (!effectiveRole || effectiveRole.length < 2) {
      setError('Choose a target role or write a custom role title.');
      return;
    }
    if (resumeBased && !user?.hasResume) {
      setError('Upload a PDF resume in Profile & PDF first, or turn off resume-based questions.');
      return;
    }

    setStarting(true);
    try {
      const res = await api.post<{
        success: true;
        data: { interview: Interview };
      }>('/interviews/start', {
        targetRole: effectiveRole,
        interviewType,
        difficulty,
        durationMinutes,
        questionCount,
        language,
        resumeBased,
        practiceFeedbackMode,
      });
      navigate(`/interview/${res.data.data.interview.id}`);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setStarting(false);
    }
  };

  return (
    <WorkspaceLayout title="Prep Worksheet" breadcrumb="interviews / setup">
      <div className="space-y-8">
        {error && <AlertBanner tone="error" message={error} onDismiss={() => setError(null)} />}

        {/* Quick Template Notes */}
        {templates.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">
                quick-start templates
              </p>
              <HandwrittenAnnotation className="text-lg" arrow="down">
                click any card to pre-fill
              </HandwrittenAnnotation>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {templates.map((tpl, idx) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  style={{ borderRadius: idx % 2 === 0 ? '11px 4px 10px 5px' : '5px 10px 4px 11px' }}
                  className="border-[1.5px] border-[#292524]/75 dark:border-stone-600 bg-[#FFF9F0] dark:bg-[#24211E] p-4 text-left shadow-[2px_2px_0px_rgba(28,25,23,0.14)] hover:bg-[#FEF9C3]/45 hover:border-[#C2410C] dark:hover:bg-stone-800 transition-colors"
                >
                  <p className="font-hand text-xl font-bold text-[#1C1917] dark:text-[#F5F0E8] leading-tight">
                    {tpl.name}
                  </p>
                  <p className="mt-1 font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                    {tpl.interviewType} · {tpl.difficulty} · {tpl.durationMinutes}m · {tpl.questionCount}Q
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Worksheet Options */}
          <SketchCard className="lg:col-span-8 p-6 sm:p-7 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="Target role" htmlFor="setup-role">
                <select
                  id="setup-role"
                  className={inputClass}
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                >
                  {PRESET_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r === 'Custom' ? 'Write a custom role...' : r}
                    </option>
                  ))}
                </select>
              </Field>

              {selectedRole === 'Custom' && (
                <Field label="Custom role title" htmlFor="custom-role">
                  <input
                    id="custom-role"
                    className={inputClass}
                    placeholder="e.g., Cloud DevOps Engineer"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                  />
                </Field>
              )}

              <Field label="Language" htmlFor="setup-lang">
                <select
                  id="setup-lang"
                  className={inputClass}
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as InterviewLanguage)}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <div className="space-y-2">
              <p className="font-typewriter text-xs font-medium text-[#292524] dark:text-stone-300">
                Interview type
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setInterviewType(t)}
                    style={{ borderRadius: '9px 4px 8px 5px / 5px 8px 4px 9px' }}
                    className={`border-[1.5px] px-3 py-2.5 text-sm font-medium transition-colors ${
                      interviewType === t
                        ? 'border-[#1C1917] bg-[#FEF9C3] text-[#1C1917] shadow-[2px_2px_0px_#1C1917] dark:border-orange-400 dark:bg-orange-600 dark:text-white'
                        : 'border-[#44403C]/70 dark:border-stone-600 bg-[#FFFDF9] dark:bg-[#1E1B18] text-[#44403C] dark:text-stone-300 hover:bg-[#F0ECE2] dark:hover:bg-stone-800'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <p className="font-typewriter text-xs font-medium text-[#292524] dark:text-stone-300">
                  Difficulty
                </p>
                <div className="flex gap-2">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      style={{ borderRadius: '7px 3px 6px 4px' }}
                      className={`flex-1 border-[1.5px] py-2 text-xs font-medium transition-colors ${
                        difficulty === d
                          ? 'border-[#1C1917] bg-[#DCFCE7] text-[#14532D] shadow-[2px_2px_0px_#1C1917] dark:border-emerald-500 dark:bg-emerald-900/50 dark:text-emerald-200'
                          : 'border-[#44403C]/65 dark:border-stone-600 bg-[#FFFDF9] dark:bg-[#1E1B18] text-[#57534E] dark:text-stone-300 hover:bg-[#F0ECE2] dark:hover:bg-stone-800'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-typewriter text-xs font-medium text-[#292524] dark:text-stone-300">
                  Duration
                </p>
                <div className="flex gap-2">
                  {DURATIONS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleDurationChange(m)}
                      style={{ borderRadius: '7px 3px 6px 4px' }}
                      className={`flex-1 border-[1.5px] py-2 font-typewriter text-xs tabular-nums transition-colors ${
                        durationMinutes === m
                          ? 'border-[#1C1917] bg-[#DBEAFE] text-[#1E3A8A] shadow-[2px_2px_0px_#1C1917] dark:border-sky-500 dark:bg-sky-900/50 dark:text-sky-200'
                          : 'border-[#44403C]/65 dark:border-stone-600 bg-[#FFFDF9] dark:bg-[#1E1B18] text-[#57534E] dark:text-stone-300 hover:bg-[#F0ECE2] dark:hover:bg-stone-800'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <Field
              label={`Question count: ${questionCount}`}
              htmlFor="question-count"
              hint={`Suggested for ${durationMinutes} min: ${recommendedQuestionsForDuration(
                durationMinutes
              )} questions`}
            >
              <input
                id="question-count"
                type="range"
                min={3}
                max={20}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="w-full accent-[#C2410C]"
              />
            </Field>

            <div className="space-y-3 border-t border-dashed border-[#292524]/30 dark:border-stone-700 pt-5">
              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E8]">
                    Resume-based questions
                  </p>
                  <p className="text-xs text-[#57534E] dark:text-stone-400">
                    {user?.hasResume
                      ? `Using ${user.resumeSummary?.fileName} to ground prompts in your projects and skills.`
                      : 'No PDF resume attached yet.'}{' '}
                    {!user?.hasResume && (
                      <Link
                        to="/profile"
                        className="text-[#C2410C] dark:text-orange-400 underline underline-offset-2"
                      >
                        Clip one in Profile
                      </Link>
                    )}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={resumeBased}
                  onChange={(e) => setResumeBased(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#44403C] text-[#C2410C] focus:ring-[#C2410C]"
                />
              </label>

              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E8]">
                    Practice feedback mode
                  </p>
                  <p className="text-xs text-[#57534E] dark:text-stone-400">
                    Peek at rubric notes right after each answer. Leave off for realistic mock
                    conditions where scores appear only on your final sheet.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={practiceFeedbackMode}
                  onChange={(e) => setPracticeFeedbackMode(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-[#44403C] text-[#C2410C] focus:ring-[#C2410C]"
                />
              </label>
            </div>
          </SketchCard>

          {/* Session Summary Card */}
          <SketchCard
            wash="beige"
            strong
            rotate="right"
            className="lg:col-span-4 p-6 space-y-5 lg:sticky lg:top-24"
          >
            <div>
              <p className="font-typewriter text-[11px] text-[#C2410C] dark:text-orange-400">
                ready check
              </p>
              <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                Your session plan
              </h2>
            </div>

            <dl className="divide-y divide-dashed divide-[#292524]/30 dark:divide-stone-700 text-sm">
              <div className="flex justify-between py-2 gap-4">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Role</dt>
                <dd className="font-semibold text-[#1C1917] dark:text-[#F5F0E8] text-right">
                  {effectiveRole || '—'}
                </dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Type</dt>
                <dd className="font-semibold">{interviewType}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Level</dt>
                <dd className="font-semibold">{difficulty}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Time</dt>
                <dd className="font-typewriter font-semibold tabular-nums">{durationMinutes} min</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Prompts</dt>
                <dd className="font-typewriter font-semibold tabular-nums">{questionCount}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Lang</dt>
                <dd>{language}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Resume</dt>
                <dd>{resumeBased ? 'Attached' : 'Off'}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">Scores</dt>
                <dd>{practiceFeedbackMode ? 'After each Q' : 'Final report'}</dd>
              </div>
            </dl>

            <Button size="lg" className="w-full" onClick={handleStart} disabled={starting}>
              <Play className="h-4 w-4" />
              <span>{starting ? 'Writing first prompt...' : 'Start practicing →'}</span>
            </Button>

            <p className="text-[11px] leading-relaxed text-[#57534E] dark:text-stone-400">
              Scores are educational practice notes, never hiring predictions.
            </p>
          </SketchCard>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
