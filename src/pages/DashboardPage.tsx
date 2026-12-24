import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { AlertBanner, Button, EmptyState, PageLoader } from '../components/common/UI';
import {
  HandwrittenAnnotation,
  PaperBadge,
  SketchCard,
  SketchProgressBar,
} from '../components/sketch/SketchKit';
import { formatDateShort, formatStatusLabel, scoreToneClass } from '../utils/format';
import type { Interview } from '../types/api';

interface OverviewData {
  totalInterviews: number;
  completedInterviews: number;
  inProgressCount: number;
  averageScore: number;
  averageTechnical: number;
  averageProblemSolving: number;
  averageCommunication: number;
  recentDelta: number | null;
  totalMinutesPracticed: number;
  recentInterviews: Interview[];
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get<{ success: true; data: OverviewData }>('/analytics/overview');
        if (active) setData(res.data.data);
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeSession = data?.recentInterviews.find(
    (i) => i.status === 'in_progress' || i.status === 'paused'
  );

  // Honest annotation derived strictly from real database data
  const scoreNote =
    !data || data.completedInterviews === 0
      ? 'Ready for page one.'
      : data.recentDelta !== null && data.recentDelta > 0
      ? 'Nice progress!'
      : data.averageScore >= 7.5
      ? 'Strong consistency so far.'
      : 'Keep practicing — every round helps.';

  return (
    <WorkspaceLayout
      title={`Hi, ${user?.name?.split(' ')[0] || 'friend'}`}
      breadcrumb="your prep notebook · overview"
      actions={
        <Link to="/interview/setup">
          <Button>
            <Play className="h-4 w-4" />
            <span>Start practicing →</span>
          </Button>
        </Link>
      }
    >
      {error && (
        <div className="mb-6">
          <AlertBanner tone="error" message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {loading ? (
        <PageLoader label="Flipping open your notebook..." />
      ) : data ? (
        <div className="space-y-8">
          {/* Expressive Intro Note */}
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <p className="text-sm text-[#57534E] dark:text-stone-400">
              Here&apos;s how you&apos;re doing so far.
            </p>
            <HandwrittenAnnotation className="text-2xl">{scoreNote}</HandwrittenAnnotation>
          </div>

          {/* Active Session Resume Strip */}
          {activeSession && (
            <SketchCard
              wash="yellow"
              strong
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-6 py-5"
            >
              <div className="space-y-1">
                <PaperBadge tone="terracotta">
                  {activeSession.status === 'paused' ? 'Paused round' : 'In progress'}
                </PaperBadge>
                <p className="font-hand text-2xl sm:text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                  {activeSession.targetRole} · {activeSession.interviewType}
                </p>
                <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-300 tabular-nums">
                  {activeSession.difficulty} · Question {activeSession.currentQuestionNumber} of{' '}
                  {activeSession.questionCount}
                </p>
              </div>
              <Link to={`/interview/${activeSession.id}`}>
                <Button variant="secondary">
                  <span>Pick back up</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </SketchCard>
          )}

          {/* Varied Paper KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SketchCard wash="sheet" rotate="left" className="p-5 space-y-2">
              <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                average score
              </p>
              <p className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums leading-none">
                {data.completedInterviews > 0 ? (
                  <span className="marker-yellow">{data.averageScore.toFixed(1)}/10</span>
                ) : (
                  '—'
                )}
              </p>
              <p className="text-xs text-[#57534E] dark:text-stone-400 tabular-nums">
                {data.recentDelta !== null
                  ? `${data.recentDelta >= 0 ? '+' : ''}${data.recentDelta.toFixed(1)} vs prior round`
                  : 'Across finished rounds'}
              </p>
            </SketchCard>

            <SketchCard wash="beige" variant="b" className="p-5 space-y-2">
              <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                rounds finished
              </p>
              <p className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums leading-none">
                {data.completedInterviews}
              </p>
              <p className="text-xs text-[#57534E] dark:text-stone-400 tabular-nums">
                {data.inProgressCount} open or paused
              </p>
            </SketchCard>

            <SketchCard wash="blue" rotate="right" className="p-5 space-y-2">
              <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                technical avg
              </p>
              <p className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums leading-none">
                {data.completedInterviews > 0 ? `${data.averageTechnical.toFixed(1)}/10` : '—'}
              </p>
              <SketchProgressBar
                tone="blue"
                percent={data.completedInterviews > 0 ? data.averageTechnical * 10 : 0}
              />
            </SketchCard>

            <SketchCard wash="green" variant="b" className="p-5 space-y-2">
              <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                communication avg
              </p>
              <p className="font-hand text-4xl font-bold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums leading-none">
                {data.completedInterviews > 0 ? `${data.averageCommunication.toFixed(1)}/10` : '—'}
              </p>
              <SketchProgressBar
                tone="green"
                percent={data.completedInterviews > 0 ? data.averageCommunication * 10 : 0}
              />
            </SketchCard>
          </div>

          {/* Sessions + Notebook Profile Notes */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                  Recent practice pages
                </h2>
                {data.recentInterviews.length > 0 && (
                  <Link
                    to="/interviews/history"
                    className="font-typewriter text-xs text-[#C2410C] dark:text-orange-400 hover:underline"
                  >
                    View all →
                  </Link>
                )}
              </div>

              {data.recentInterviews.length === 0 ? (
                <EmptyState
                  title="Your notebook is still empty."
                  description="Let's start your first interview so your scores, margin notes, and progress lines begin filling in here."
                  action={
                    <Link to="/interview/setup">
                      <Button>Start your first interview →</Button>
                    </Link>
                  }
                />
              ) : (
                <SketchCard className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b-[1.5px] border-[#292524]/60 dark:border-stone-700 bg-[#F0ECE2]/75 dark:bg-stone-800/70 font-typewriter text-[11px] text-[#44403C] dark:text-stone-300">
                        <tr>
                          <th className="px-4 py-3">Role &amp; format</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Score</th>
                          <th className="px-4 py-3 text-right">Open</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dashed divide-stone-300 dark:divide-stone-700">
                        {data.recentInterviews.map((session) => (
                          <tr
                            key={session.id}
                            className="hover:bg-[#FEF9C3]/25 dark:hover:bg-stone-800/35"
                          >
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#1C1917] dark:text-[#F5F0E8]">
                                {session.targetRole}
                              </p>
                              <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                                {session.interviewType} · {session.difficulty} · {session.language}
                              </p>
                            </td>
                            <td className="px-4 py-3 font-typewriter text-xs text-[#57534E] dark:text-stone-400 whitespace-nowrap tabular-nums">
                              {formatDateShort(session.startedAt)}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#292524] dark:text-stone-300 whitespace-nowrap">
                              {formatStatusLabel(session.status)}
                            </td>
                            <td className="px-4 py-3 text-right font-typewriter text-sm font-semibold whitespace-nowrap tabular-nums">
                              {typeof session.overallScore === 'number' ? (
                                <span className={scoreToneClass(session.overallScore)}>
                                  {session.overallScore.toFixed(1)}/10
                                </span>
                              ) : (
                                <span className="text-stone-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              {session.status === 'report_generated' ? (
                                <Link
                                  to={`/interview/${session.id}/report`}
                                  className="font-typewriter text-xs font-medium text-[#C2410C] dark:text-orange-400 hover:underline"
                                >
                                  Report
                                </Link>
                              ) : (
                                <Link
                                  to={`/interview/${session.id}`}
                                  className="font-typewriter text-xs font-medium text-[#C2410C] dark:text-orange-400 hover:underline"
                                >
                                  Resume
                                </Link>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SketchCard>
              )}
            </div>

            <div className="space-y-4">
              <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                Cover sheet
              </h2>
              <SketchCard wash="terracotta" rotate="right" className="p-5 space-y-4">
                <div className="space-y-0.5 text-sm">
                  <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                    target role
                  </p>
                  <p className="font-semibold text-[#1C1917] dark:text-[#F5F0E8]">
                    {user?.targetRole || 'Not set'}
                  </p>
                </div>
                <div className="space-y-0.5 text-sm border-t border-dashed border-[#292524]/25 dark:border-stone-700 pt-3">
                  <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                    experience
                  </p>
                  <p className="text-[#292524] dark:text-stone-200">{user?.experienceLevel}</p>
                </div>
                <div className="space-y-0.5 text-sm border-t border-dashed border-[#292524]/25 dark:border-stone-700 pt-3">
                  <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                    resume pdf
                  </p>
                  <p className="text-[#292524] dark:text-stone-200 break-all">
                    {user?.hasResume && user.resumeSummary
                      ? user.resumeSummary.fileName
                      : 'None attached yet'}
                  </p>
                </div>
                <div className="space-y-0.5 text-sm border-t border-dashed border-[#292524]/25 dark:border-stone-700 pt-3">
                  <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                    time logged
                  </p>
                  <p className="font-typewriter text-sm tabular-nums text-[#292524] dark:text-stone-200">
                    {data.totalMinutesPracticed} min practiced
                  </p>
                </div>
                <Link to="/profile" className="block pt-1">
                  <Button variant="outline" size="sm" className="w-full">
                    Edit profile &amp; PDF
                  </Button>
                </Link>
              </SketchCard>
            </div>
          </div>
        </div>
      ) : null}
    </WorkspaceLayout>
  );
}
