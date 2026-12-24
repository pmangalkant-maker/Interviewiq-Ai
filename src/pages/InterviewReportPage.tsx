import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronDown, ChevronUp, Printer, RotateCcw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, getApiErrorMessage } from '../services/api';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { AlertBanner, Button, PageLoader } from '../components/common/UI';
import {
  HandwrittenAnnotation,
  PaperBadge,
  PaperPanel,
  SketchCard,
} from '../components/sketch/SketchKit';
import { formatDateShort, formatDuration, scoreToneClass } from '../utils/format';
import type { Interview, InterviewReport } from '../types/api';

export function InterviewReportPage() {
  const { id } = useParams<{ id: string }>();
  const [interview, setInterview] = useState<Interview | null>(null);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      try {
        const res = await api.get<{
          success: true;
          data: { interview: Interview; report: InterviewReport };
        }>(`/interviews/${id}/report`);
        if (active) {
          setInterview(res.data.data.interview);
          setReport(res.data.data.report);
          setExpandedQuestion(res.data.data.report.answerBreakdown[0]?.questionId || null);
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <WorkspaceLayout title="Assessment Sheet" breadcrumb="interviews / report">
        <PageLoader label="Reading your report sheet..." />
      </WorkspaceLayout>
    );
  }

  if (error || !report || !interview) {
    return (
      <WorkspaceLayout title="Assessment Sheet" breadcrumb="interviews / report">
        <div className="space-y-4">
          <AlertBanner tone="error" message={error || 'Report could not be found.'} />
          <Link to="/interviews/history">
            <Button variant="outline">Back to past sessions</Button>
          </Link>
        </div>
      </WorkspaceLayout>
    );
  }

  const radarData = [
    { metric: 'Technical', score: report.technicalScore },
    { metric: 'Problem Solving', score: report.problemSolvingScore },
    { metric: 'Communication', score: report.communicationScore },
    { metric: 'Overall', score: report.overallScore },
  ];

  const reportMood =
    report.overallScore >= 8
      ? 'Really strong round!'
      : report.overallScore >= 6
      ? 'Solid foundation — a few gaps to close.'
      : "Good practice — let's strengthen the basics below.";

  return (
    <WorkspaceLayout
      title={`${interview.targetRole} Report`}
      breadcrumb={`${interview.interviewType} · ${interview.difficulty} · ${formatDateShort(
        report.generatedAt
      )}`}
      actions={
        <div className="no-print flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            <span>Print sheet</span>
          </Button>
          <Link to="/interview/setup">
            <Button size="sm">
              <RotateCcw className="h-4 w-4" />
              <span>Practice again</span>
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">
            Educational practice feedback from your submitted answers — never a hiring prediction.
          </p>
          <HandwrittenAnnotation className="text-2xl no-print">{reportMood}</HandwrittenAnnotation>
        </div>

        {/* Highlighted Score Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print-break-avoid">
          <SketchCard wash="yellow" strong rotate="left" className="p-5">
            <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
              overall score
            </p>
            <p
              className={`mt-2 font-hand text-5xl font-bold leading-none tabular-nums ${scoreToneClass(
                report.overallScore
              )}`}
            >
              {report.overallScore.toFixed(1)}/10
            </p>
            <p className="mt-2 font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 tabular-nums">
              {report.answerBreakdown.length} of {interview.questionCount} answered
            </p>
          </SketchCard>

          <SketchCard wash="blue" variant="b" className="p-5">
            <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
              technical
            </p>
            <p className="mt-2 font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
              {report.technicalScore.toFixed(1)}/10
            </p>
            <p className="mt-1 text-xs text-[#57534E] dark:text-stone-400">
              Correctness &amp; depth
            </p>
          </SketchCard>

          <SketchCard wash="terracotta" className="p-5">
            <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
              problem solving
            </p>
            <p className="mt-2 font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
              {report.problemSolvingScore.toFixed(1)}/10
            </p>
            <p className="mt-1 text-xs text-[#57534E] dark:text-stone-400">
              Reasoning &amp; trade-offs
            </p>
          </SketchCard>

          <SketchCard wash="green" variant="b" rotate="right" className="p-5">
            <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
              communication
            </p>
            <p className="mt-2 font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
              {report.communicationScore.toFixed(1)}/10
            </p>
            <p className="mt-1 font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 tabular-nums">
              time {formatDuration(interview.elapsedSeconds)}
            </p>
          </SketchCard>
        </div>

        {/* Executive Summary Sheet */}
        <PaperPanel ruled className="p-6 sm:p-7 space-y-4 print-break-avoid">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Mentor summary
            </h2>
            <PaperBadge tone="beige">
              Next level: {report.suggestedNextDifficulty}
            </PaperBadge>
          </div>
          <p className="text-sm leading-relaxed text-[#292524] dark:text-stone-200">
            {report.executiveSummary}
          </p>
          <p className="text-sm leading-relaxed text-[#44403C] dark:text-stone-300 border-t border-dashed border-stone-300 dark:border-stone-700 pt-3">
            <span className="font-typewriter text-xs font-semibold text-[#C2410C] dark:text-orange-400 mr-2">
              Communication:
            </span>
            {report.communicationFeedback}
          </p>
        </PaperPanel>

        {/* Simple Ink-Stroked Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print-break-avoid">
          <SketchCard className="p-6">
            <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8] mb-4">
              Scores by topic
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report.topicScores} margin={{ left: -16, right: 12 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#d6d3d1" />
                  <XAxis dataKey="topic" tick={{ fontSize: 11, fill: '#57534E' }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#57534E' }} />
                  <Tooltip />
                  <Bar
                    dataKey="score"
                    fill="#C2410C"
                    fillOpacity={0.85}
                    stroke="#1C1917"
                    strokeWidth={1.2}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SketchCard>

          <SketchCard variant="b" className="p-6">
            <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8] mb-4">
              Competency balance
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#d6d3d1" />
                  <PolarAngleAxis dataKey="metric" tick={{ fontSize: 12, fill: '#57534E' }} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#292524"
                    strokeWidth={2}
                    fill="#FDE047"
                    fillOpacity={0.45}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </SketchCard>
        </div>

        {/* Highlighted Takeaways */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 print-break-avoid">
          <SketchCard wash="green" className="p-5 space-y-2.5">
            <h3 className="font-hand text-2xl font-bold text-[#14532D] dark:text-emerald-300">
              Strong areas
            </h3>
            <ul className="space-y-1.5 text-sm text-[#292524] dark:text-stone-200">
              {report.strengths.map((s, i) => (
                <li key={i}>• {s}</li>
              ))}
            </ul>
          </SketchCard>

          <SketchCard wash="yellow" variant="b" className="p-5 space-y-2.5">
            <h3 className="font-hand text-2xl font-bold text-[#92400E] dark:text-amber-300">
              Let&apos;s improve this
            </h3>
            <ul className="space-y-1.5 text-sm text-[#292524] dark:text-stone-200">
              {report.weakAreas.map((w, i) => (
                <li key={i}>• {w}</li>
              ))}
            </ul>
          </SketchCard>

          <SketchCard wash="beige" className="p-5 space-y-2.5">
            <h3 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Topics to revise
            </h3>
            <ul className="space-y-1.5 text-sm text-[#292524] dark:text-stone-200">
              {(report.topicGaps.length > 0 ? report.topicGaps : report.recommendedTopics).map(
                (t, i) => (
                  <li key={i}>• {t}</li>
                )
              )}
            </ul>
          </SketchCard>
        </div>

        {/* Question-wise Annotated Sheet */}
        <section className="space-y-4">
          <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
            Question-by-question notes
          </h2>
          <SketchCard className="divide-y divide-dashed divide-stone-300 dark:divide-stone-700 overflow-hidden">
            {report.answerBreakdown.map((item) => {
              const open = expandedQuestion === item.questionId;
              return (
                <div key={item.questionId} className="print-break-avoid">
                  <button
                    type="button"
                    onClick={() => setExpandedQuestion(open ? null : item.questionId)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#FEF9C3]/25 dark:hover:bg-stone-800/40"
                  >
                    <div className="min-w-0">
                      <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                        Q{item.sequenceNumber} · {item.category}
                        {item.isFollowUp ? ' · follow-up' : ''}
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-[#1C1917] dark:text-[#F5F0E8]">
                        {item.questionText}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-typewriter text-sm font-semibold tabular-nums ${scoreToneClass(
                          item.score
                        )}`}
                      >
                        {item.score.toFixed(1)}/10
                      </span>
                      {open ? (
                        <ChevronUp className="h-4 w-4 text-[#57534E] no-print" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#57534E] no-print" />
                      )}
                    </div>
                  </button>

                  {open && (
                    <div className="px-5 pb-6 space-y-4 border-t border-dashed border-stone-300 dark:border-stone-700 pt-4 text-sm">
                      <div>
                        <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                          what you wrote
                        </p>
                        <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-[#292524] dark:text-stone-200 bg-[#FAFAF5] dark:bg-stone-900/60 border border-stone-200 dark:border-stone-700 rounded-[7px_3px_6px_4px] p-3.5">
                          {item.answerText}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-typewriter text-xs border-y border-dashed border-stone-300 dark:border-stone-700 py-3">
                        <div>
                          <p className="text-[#57534E] dark:text-stone-400">Correct</p>
                          <p className="font-semibold mt-0.5 tabular-nums">
                            {item.criteria.technicalCorrectness}/10
                          </p>
                        </div>
                        <div>
                          <p className="text-[#57534E] dark:text-stone-400">Depth</p>
                          <p className="font-semibold mt-0.5 tabular-nums">
                            {item.criteria.conceptualDepth}/10
                          </p>
                        </div>
                        <div>
                          <p className="text-[#57534E] dark:text-stone-400">Logic</p>
                          <p className="font-semibold mt-0.5 tabular-nums">
                            {item.criteria.problemSolving}/10
                          </p>
                        </div>
                        <div>
                          <p className="text-[#57534E] dark:text-stone-400">Clarity</p>
                          <p className="font-semibold mt-0.5 tabular-nums">
                            {item.criteria.clarity}/10
                          </p>
                        </div>
                        <div>
                          <p className="text-[#57534E] dark:text-stone-400">Structure</p>
                          <p className="font-semibold mt-0.5 tabular-nums">
                            {item.criteria.structure}/10
                          </p>
                        </div>
                      </div>

                      <p className="leading-relaxed text-[#292524] dark:text-stone-200">
                        {item.feedback}
                      </p>

                      {item.evidence.length > 0 && (
                        <div>
                          <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                            evidence from your answer
                          </p>
                          <ul className="mt-1 space-y-1 text-xs text-[#44403C] dark:text-stone-300 italic">
                            {item.evidence.map((ev, i) => (
                              <li key={i}>“{ev}”</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="bg-[#DCFCE7]/40 dark:bg-emerald-950/25 border border-[#15803D]/25 rounded-[7px_3px_6px_4px] p-3.5">
                          <p className="font-typewriter font-semibold text-[#14532D] dark:text-emerald-300">
                            Went well
                          </p>
                          <ul className="mt-1 space-y-1 text-[#292524] dark:text-stone-300">
                            {item.didWell.length > 0 ? (
                              item.didWell.map((d, i) => <li key={i}>• {d}</li>)
                            ) : (
                              <li>None highlighted.</li>
                            )}
                          </ul>
                        </div>
                        <div className="bg-[#FEF9C3]/40 dark:bg-yellow-950/25 border border-[#B45309]/25 rounded-[4px_7px_4px_6px] p-3.5">
                          <p className="font-typewriter font-semibold text-[#92400E] dark:text-amber-300">
                            Missing / inaccurate
                          </p>
                          <ul className="mt-1 space-y-1 text-[#292524] dark:text-stone-300">
                            {[...item.missingConcepts, ...item.incorrectClaims].length > 0 ? (
                              [...item.missingConcepts, ...item.incorrectClaims].map((m, i) => (
                                <li key={i}>• {m}</li>
                              ))
                            ) : (
                              <li>No major gaps noted.</li>
                            )}
                          </ul>
                        </div>
                      </div>

                      <div className="bg-[#DBEAFE]/35 dark:bg-sky-950/25 border border-[#1E3A8A]/25 rounded-[8px_4px_7px_4px] p-4 space-y-1.5">
                        <p className="font-typewriter text-[11px] font-semibold text-[#1E3A8A] dark:text-sky-300">
                          better sample answer
                        </p>
                        <p className="text-xs leading-relaxed text-[#292524] dark:text-stone-200 whitespace-pre-wrap">
                          {item.improvedAnswer}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </SketchCard>
        </section>

        {/* 7-Day Study Plan */}
        <PaperPanel ruled className="p-6 sm:p-7 space-y-4 print-break-avoid">
          <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
            Your 7-day study sheet
          </h2>
          <div className="divide-y divide-dashed divide-stone-300 dark:divide-stone-700">
            {report.improvementPlan.map((step) => (
              <div
                key={step.day}
                className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 text-sm"
              >
                <div className="sm:col-span-3 font-semibold text-[#C2410C] dark:text-orange-400">
                  Day {step.day} · {step.focus}
                </div>
                <div className="sm:col-span-6 text-[#292524] dark:text-stone-200">
                  {step.action}
                </div>
                <div className="sm:col-span-3 font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                  {step.resourceHint}
                </div>
              </div>
            ))}
          </div>
        </PaperPanel>
      </div>
    </WorkspaceLayout>
  );
}
