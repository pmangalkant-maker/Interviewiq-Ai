import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { AlertBanner, Button, ConfirmModal, PageLoader } from '../components/common/UI';
import { PaperBadge, PaperPanel, SketchProgressBar } from '../components/sketch/SketchKit';
import { formatDuration, scoreToneClass } from '../utils/format';
import type { Answer, Interview, InterviewQuestion } from '../types/api';

interface SessionResponse {
  interview: Interview;
  questions: InterviewQuestion[];
  answers: Answer[];
  currentQuestion: InterviewQuestion | null;
  hasReport: boolean;
}

export function InterviewRoomPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [interview, setInterview] = useState<Interview | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<InterviewQuestion | null>(null);

  const [answerText, setAnswerText] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [generatingNext, setGeneratingNext] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<{
    answer: Answer;
    evaluationVisible: boolean;
    isLastQuestion: boolean;
  } | null>(null);

  const [endModalOpen, setEndModalOpen] = useState(false);
  const [dictating, setDictating] = useState(false);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const loadSession = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const res = await api.get<{ success: true; data: SessionResponse }>(`/interviews/${id}`);
      const data = res.data.data;
      setInterview(data.interview);
      setQuestions(data.questions);
      setAnswers(data.answers);
      setCurrentQuestion(data.currentQuestion);
      setElapsedSeconds(data.interview.elapsedSeconds || 0);

      if (data.hasReport && data.interview.status === 'report_generated') {
        navigate(`/interview/${data.interview.id}/report`, { replace: true });
        return;
      }

      if (data.currentQuestion) {
        const existingAns = data.answers.find((a) => a.questionId === data.currentQuestion?.id);
        if (existingAns) {
          setLastSubmitted({
            answer: existingAns,
            evaluationVisible: data.interview.practiceFeedbackMode && Boolean(existingAns.evaluation),
            isLastQuestion: data.currentQuestion.sequenceNumber >= data.interview.questionCount,
          });
        } else {
          setLastSubmitted(null);
        }
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!interview || interview.status !== 'in_progress') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [interview?.status]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleDictation = () => {
    if (dictating) {
      recognitionRef.current?.stop();
      setDictating(false);
      return;
    }
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .webkitSpeechRecognition;

    if (!SpeechRec) {
      setError('Speech dictation is not supported in this browser. Type your response directly.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang =
        interview?.language === 'Hindi'
          ? 'hi-IN'
          : interview?.language === 'Hinglish'
          ? 'en-IN'
          : 'en-US';
      rec.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript + ' ';
        }
        setAnswerText((prev) => (prev ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
      };
      rec.onerror = () => setDictating(false);
      rec.onend = () => setDictating(false);
      rec.start();
      recognitionRef.current = rec;
      setDictating(true);
    } catch {
      setError('Could not access microphone for dictation.');
      setDictating(false);
    }
  };

  const handleSubmitAnswer = async () => {
    if (!interview || !currentQuestion) return;
    if (answerText.trim().length < 2) {
      setError('Write a response before submitting your answer.');
      return;
    }
    setError(null);
    setSubmitting(true);
    if (dictating) {
      recognitionRef.current?.stop();
      setDictating(false);
    }
    try {
      const res = await api.post<{
        success: true;
        data: {
          answer: Answer;
          evaluationVisible: boolean;
          canGenerateNext: boolean;
          isLastQuestion: boolean;
        };
      }>(`/interviews/${interview.id}/answer`, {
        questionId: currentQuestion.id,
        answerText: answerText.trim(),
        elapsedSeconds,
      });

      const payload = res.data.data;
      setAnswers((prev) => [...prev, payload.answer]);
      setQuestions((prev) =>
        prev.map((q) => (q.id === currentQuestion.id ? { ...q, status: 'answered' } : q))
      );
      setCurrentQuestion({ ...currentQuestion, status: 'answered' });
      setLastSubmitted({
        answer: payload.answer,
        evaluationVisible: payload.evaluationVisible,
        isLastQuestion: payload.isLastQuestion,
      });
      setAnswerText('');
      setShowHint(false);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = async () => {
    if (!interview) return;
    setError(null);
    setGeneratingNext(true);
    try {
      const res = await api.post<{
        success: true;
        data: { done: boolean; question: InterviewQuestion | null };
      }>(`/interviews/${interview.id}/next-question`);
      if (res.data.data.done || !res.data.data.question) {
        await handleCompleteInterview();
        return;
      }
      const nextQ = res.data.data.question;
      setQuestions((prev) => (prev.some((q) => q.id === nextQ.id) ? prev : [...prev, nextQ]));
      setCurrentQuestion(nextQ);
      setInterview({ ...interview, currentQuestionNumber: nextQ.sequenceNumber });
      setLastSubmitted(null);
      setAnswerText('');
      setShowHint(false);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setGeneratingNext(false);
    }
  };

  const handleTogglePause = async () => {
    if (!interview) return;
    setError(null);
    const action = interview.status === 'paused' ? 'resume' : 'pause';
    try {
      const res = await api.patch<{ success: true; data: { interview: Interview } }>(
        `/interviews/${interview.id}/state`,
        { action, elapsedSeconds }
      );
      setInterview(res.data.data.interview);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleCompleteInterview = async () => {
    if (!interview) return;
    setError(null);
    setCompleting(true);
    try {
      await api.post(`/interviews/${interview.id}/complete`, { elapsedSeconds });
      setEndModalOpen(false);
      navigate(`/interview/${interview.id}/report`);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setEndModalOpen(false);
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] flex items-center justify-center">
        <PageLoader label="Preparing your interview sheet..." />
      </div>
    );
  }

  if (!interview) {
    return (
      <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] flex flex-col items-center justify-center px-6 gap-4">
        <AlertBanner tone="error" message={error || 'Interview session not found.'} />
        <Link to="/dashboard">
          <Button variant="outline">Back to notebook</Button>
        </Link>
      </div>
    );
  }

  const totalSeconds = interview.durationMinutes * 60;
  const remainingSeconds = Math.max(0, totalSeconds - elapsedSeconds);
  const progressPercent = Math.min(
    100,
    Math.round(((currentQuestion?.sequenceNumber || 1) / interview.questionCount) * 100)
  );
  const answeredCount = answers.length;
  const isPaused = interview.status === 'paused';

  return (
    <div className="min-h-screen bg-[#FAFAF5] dark:bg-[#1A1816] text-[#1C1917] dark:text-[#F5F0E8] flex flex-col">
      {/* Focused Calm Header — zero wobble animations inside the room */}
      <header className="sticky top-0 z-30 border-b-[1.5px] border-[#292524]/80 dark:border-stone-700 bg-[#FFF9F0] dark:bg-[#221F1C]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="min-w-0">
            <p className="font-hand text-2xl font-bold leading-none text-[#1C1917] dark:text-[#F5F0E8] truncate">
              {interview.targetRole}
            </p>
            <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 truncate mt-0.5">
              {interview.interviewType} · {interview.difficulty} · {interview.language}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`font-typewriter text-sm font-semibold tabular-nums ${
                remainingSeconds < 120
                  ? 'text-[#B91C1C] dark:text-red-400'
                  : 'text-[#292524] dark:text-stone-200'
              }`}
              title="Time remaining"
            >
              {formatDuration(remainingSeconds)}
            </span>

            {(interview.status === 'in_progress' || interview.status === 'paused') && (
              <Button variant="outline" size="sm" onClick={handleTogglePause}>
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setEndModalOpen(true)}
              disabled={completing}
            >
              End round
            </Button>
          </div>
        </div>
        <div className="mx-auto max-w-4xl px-4 sm:px-6 pb-2.5">
          <SketchProgressBar percent={progressPercent} />
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6 py-9 space-y-6">
        {error && (
          <AlertBanner
            tone="error"
            message={error}
            onDismiss={() => setError(null)}
            action={
              lastSubmitted && !lastSubmitted.isLastQuestion ? (
                <Button size="sm" variant="outline" onClick={handleNextQuestion}>
                  Retry
                </Button>
              ) : null
            }
          />
        )}

        {isPaused && (
          <AlertBanner
            tone="info"
            message="This session is paused and saved. Resume whenever you're ready."
            action={
              <Button size="sm" onClick={handleTogglePause}>
                Resume
              </Button>
            }
          />
        )}

        {remainingSeconds === 0 && interview.status === 'in_progress' && (
          <AlertBanner
            tone="info"
            message="Scheduled time is up. Submit your current answer or finish to view your report sheet."
            action={
              <Button size="sm" onClick={() => setEndModalOpen(true)}>
                Finish &amp; report
              </Button>
            }
          />
        )}

        {/* Active Question Paper Sheet (calm, flat, zero rotation for focus) */}
        {currentQuestion && (
          <PaperPanel ruled className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-typewriter text-xs font-semibold text-[#C2410C] dark:text-orange-400 tabular-nums">
                  Question {currentQuestion.sequenceNumber} of {interview.questionCount}
                </span>
                {currentQuestion.isFollowUp && <PaperBadge tone="yellow">Follow-up</PaperBadge>}
              </div>
              <span className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                {currentQuestion.category} · {currentQuestion.difficulty}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold leading-snug text-[#1C1917] dark:text-[#F5F0E8]">
              {currentQuestion.questionText}
            </h1>

            {currentQuestion.clarificationHint && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1.5 font-typewriter text-xs text-[#57534E] hover:text-[#C2410C] dark:text-stone-400 dark:hover:text-orange-400"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>{showHint ? 'Hide hint' : 'Need a quick clarification?'}</span>
                </button>
                {showHint && (
                  <p className="mt-2 sketch-dashed bg-[#FEF9C3]/40 dark:bg-yellow-950/25 px-3.5 py-2.5 text-xs leading-relaxed text-[#44403C] dark:text-stone-300">
                    {currentQuestion.clarificationHint}
                  </p>
                )}
              </div>
            )}
          </PaperPanel>
        )}

        {/* Answer Input or Saved Confirmation */}
        {!lastSubmitted ? (
          <PaperPanel className="p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="candidate-answer-input"
                className="font-typewriter text-xs font-medium text-[#292524] dark:text-stone-300"
              >
                Your response
              </label>
              <button
                type="button"
                onClick={toggleDictation}
                disabled={isPaused || submitting}
                style={{ borderRadius: '7px 3px 6px 4px' }}
                className={`inline-flex items-center gap-1.5 border-[1.5px] px-2.5 py-1.5 font-typewriter text-[11px] transition-colors ${
                  dictating
                    ? 'border-[#B91C1C] bg-[#FEE2E2]/65 text-[#7F1D1D] dark:border-red-700 dark:bg-red-950/40 dark:text-red-200'
                    : 'border-[#44403C]/65 dark:border-stone-600 text-[#44403C] dark:text-stone-300 hover:bg-[#F0ECE2] dark:hover:bg-stone-800'
                }`}
              >
                {dictating ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                <span>{dictating ? 'Stop mic' : 'Dictate'}</span>
              </button>
            </div>

            <textarea
              id="candidate-answer-input"
              rows={8}
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              disabled={isPaused || submitting}
              placeholder="Take your time and walk through your reasoning clearly. A concrete example helps."
              className="w-full rounded-[8px_4px_7px_5px] border-[1.5px] border-[#44403C] dark:border-stone-600 bg-[#FAFAF5] dark:bg-[#1A1816] px-4 py-3 text-sm leading-relaxed text-[#1C1917] dark:text-stone-100 placeholder:text-[#78716C] focus:border-[#C2410C] focus:bg-[#FFFDF9] dark:focus:bg-[#1E1B18] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/20 resize-y"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 tabular-nums">
                {answerText.trim() ? answerText.trim().split(/\s+/).length : 0} words ·{' '}
                {interview.practiceFeedbackMode
                  ? 'practice notes on'
                  : 'scores saved for final report'}
              </p>

              <Button
                onClick={handleSubmitAnswer}
                disabled={submitting || isPaused || answerText.trim().length < 2}
                size="lg"
                className="hover:!animate-none"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? 'Reviewing answer...' : 'Submit answer'}</span>
              </Button>
            </div>
          </PaperPanel>
        ) : (
          <PaperPanel className="p-6 space-y-5">
            {lastSubmitted.evaluationVisible && lastSubmitted.answer.evaluation ? (
              <div className="space-y-4">
                <div className="flex items-baseline justify-between border-b border-dashed border-stone-300 dark:border-stone-700 pb-4">
                  <div>
                    <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                      practice margin note
                    </p>
                    <p
                      className={`font-hand text-4xl font-bold tabular-nums ${scoreToneClass(
                        lastSubmitted.answer.evaluation.score
                      )}`}
                    >
                      {lastSubmitted.answer.evaluation.score.toFixed(1)} / 10
                    </p>
                  </div>
                  <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 tabular-nums">
                    confidence: {Math.round(lastSubmitted.answer.evaluation.confidence * 100)}%
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-[#292524] dark:text-stone-200">
                  {lastSubmitted.answer.evaluation.feedback}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
                  <div className="bg-[#DCFCE7]/45 dark:bg-emerald-950/25 border border-[#15803D]/30 rounded-[7px_3px_6px_4px] p-3.5">
                    <p className="font-typewriter font-semibold text-[#14532D] dark:text-emerald-300">
                      Covered well
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[#292524] dark:text-stone-300">
                      {lastSubmitted.answer.evaluation.didWell.length > 0 ? (
                        lastSubmitted.answer.evaluation.didWell.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))
                      ) : (
                        <li>No strong points recorded.</li>
                      )}
                    </ul>
                  </div>
                  <div className="bg-[#FEF9C3]/45 dark:bg-yellow-950/25 border border-[#B45309]/30 rounded-[4px_7px_4px_6px] p-3.5">
                    <p className="font-typewriter font-semibold text-[#92400E] dark:text-amber-300">
                      Missing concepts
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[#292524] dark:text-stone-300">
                      {lastSubmitted.answer.evaluation.missingConcepts.length > 0 ? (
                        lastSubmitted.answer.evaluation.missingConcepts.map((item, i) => (
                          <li key={i}>• {item}</li>
                        ))
                      ) : (
                        <li>Core concepts addressed.</li>
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <p className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                  Got it — saved to your sheet.
                </p>
                <p className="text-sm text-[#57534E] dark:text-stone-400">
                  Scores stay tucked away until you finish the round so you can focus fully on the
                  next prompt.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-dashed border-stone-300 dark:border-stone-700 pt-4">
              {lastSubmitted.isLastQuestion ? (
                <Button size="lg" onClick={handleCompleteInterview} disabled={completing}>
                  <span>{completing ? 'Writing report sheet...' : 'Finish & open report'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button size="lg" onClick={handleNextQuestion} disabled={generatingNext}>
                  <span>{generatingNext ? 'Writing next prompt...' : 'Next question'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </PaperPanel>
        )}

        {/* Collapsible Session Transcript */}
        {answers.length > 0 && (
          <PaperPanel className="overflow-hidden">
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-3.5 font-typewriter text-xs font-medium text-[#44403C] dark:text-stone-300 hover:bg-[#F0ECE2]/60 dark:hover:bg-stone-800/40"
            >
              <span className="tabular-nums">Earlier responses ({answers.length})</span>
              {showTranscript ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showTranscript && (
              <div className="divide-y divide-dashed divide-stone-300 dark:divide-stone-700 border-t border-dashed border-stone-300 dark:border-stone-700 px-5">
                {answers.map((ans) => {
                  const q = questions.find((item) => item.id === ans.questionId);
                  return (
                    <div key={ans.id} className="py-4 space-y-1.5 text-sm">
                      <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                        Q{q?.sequenceNumber || '?'} · {q?.category || 'Prompt'}
                      </p>
                      <p className="font-medium text-[#1C1917] dark:text-[#F5F0E8]">
                        {q?.questionText}
                      </p>
                      <p className="text-xs text-[#57534E] dark:text-stone-400 whitespace-pre-wrap leading-relaxed">
                        {ans.answerText}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </PaperPanel>
        )}
      </main>

      <ConfirmModal
        open={endModalOpen}
        title="Wrap up this round?"
        description={
          answeredCount > 0
            ? `You've saved ${answeredCount} answer${
                answeredCount === 1 ? '' : 's'
              }. Ending now will score your responses and generate your annotated report sheet.`
            : 'No answers have been saved yet. Submit at least one response for a report, or head back to your notebook.'
        }
        confirmLabel={answeredCount > 0 ? 'Generate report' : 'Back to notebook'}
        cancelLabel="Keep practicing"
        loading={completing}
        onCancel={() => setEndModalOpen(false)}
        onConfirm={() => {
          if (answeredCount > 0) {
            handleCompleteInterview();
          } else {
            navigate('/dashboard');
          }
        }}
      />
    </div>
  );
}
