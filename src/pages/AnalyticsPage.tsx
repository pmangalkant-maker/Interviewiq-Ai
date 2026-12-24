import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, getApiErrorMessage } from '../services/api';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { AlertBanner, Button, EmptyState, PageLoader } from '../components/common/UI';
import { HandwrittenAnnotation, SketchCard } from '../components/sketch/SketchKit';

interface ProgressData {
  timeline: Array<{
    index: number;
    date: string;
    label: string;
    role: string;
    type: string;
    overallScore: number;
    technicalScore: number;
    problemSolvingScore: number;
    communicationScore: number;
  }>;
  byType: Array<{ type: string; sessions: number; averageScore: number }>;
}

interface SkillsData {
  topics: Array<{ topic: string; averageScore: number; questionsAnswered: number }>;
  strongestAreas: Array<{ topic: string; averageScore: number; questionsAnswered: number }>;
  weakestAreas: Array<{ topic: string; averageScore: number; questionsAnswered: number }>;
  frequentlyMissedConcepts: Array<{ concept: string; occurrences: number }>;
}

export function AnalyticsPage() {
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [skills, setSkills] = useState<SkillsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [progRes, skillsRes] = await Promise.all([
          api.get<{ success: true; data: ProgressData }>('/analytics/progress'),
          api.get<{ success: true; data: SkillsData }>('/analytics/skills'),
        ]);
        if (active) {
          setProgress(progRes.data.data);
          setSkills(skillsRes.data.data);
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
  }, []);

  const hasData = (progress?.timeline.length || 0) > 0;

  return (
    <WorkspaceLayout title="Progress Journal" breadcrumb="notebook / analytics">
      {error && (
        <div className="mb-6">
          <AlertBanner tone="error" message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {loading ? (
        <PageLoader label="Tallying your progress notes..." />
      ) : !hasData ? (
        <EmptyState
          title="Your progress log is still blank."
          description="Finish your first mock interview and real trends, topic scores, and recurring gaps will show up right here."
          action={
            <Link to="/interview/setup">
              <Button>Start your first interview →</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm text-[#57534E] dark:text-stone-400">
              Here&apos;s how your scores have moved across real completed rounds.
            </p>
            {skills?.strongestAreas[0] && (
              <HandwrittenAnnotation className="text-2xl">
                Strongest so far: {skills.strongestAreas[0].topic}
              </HandwrittenAnnotation>
            )}
          </div>

          <SketchCard className="p-6">
            <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8] mb-4">
              Score progression
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progress!.timeline} margin={{ left: -12, right: 16 }}>
                  <CartesianGrid strokeDasharray="4 4" stroke="#d6d3d1" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#57534E' }} />
                  <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#57534E' }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line
                    type="monotone"
                    dataKey="overallScore"
                    name="Overall"
                    stroke="#1C1917"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#C2410C' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="technicalScore"
                    name="Technical"
                    stroke="#C2410C"
                    strokeWidth={1.8}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="communicationScore"
                    name="Communication"
                    stroke="#15803D"
                    strokeWidth={1.8}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </SketchCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <SketchCard variant="b" className="p-6">
              <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8] mb-4">
                Average by interview type
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={progress!.byType} margin={{ left: -12, right: 12 }}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#d6d3d1" />
                    <XAxis dataKey="type" tick={{ fontSize: 12, fill: '#57534E' }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: '#57534E' }} />
                    <Tooltip />
                    <Bar
                      dataKey="averageScore"
                      name="Avg score"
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

            <SketchCard wash="yellow" className="p-6">
              <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8] mb-3">
                Frequently missed concepts
              </h2>
              {skills && skills.frequentlyMissedConcepts.length > 0 ? (
                <div className="divide-y divide-dashed divide-[#292524]/25 dark:divide-stone-700 text-sm">
                  {skills.frequentlyMissedConcepts.map((item) => (
                    <div
                      key={item.concept}
                      className="flex items-center justify-between py-2.5 gap-3"
                    >
                      <span className="text-[#292524] dark:text-stone-200">{item.concept}</span>
                      <span className="font-typewriter text-xs text-[#92400E] dark:text-amber-300 tabular-nums shrink-0">
                        {item.occurrences}x
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#57534E] dark:text-stone-400">
                  No recurring missing concepts recorded yet.
                </p>
              )}
            </SketchCard>
          </div>

          {skills && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <SketchCard wash="green" rotate="left" className="p-6">
                <h2 className="font-hand text-2xl font-bold text-[#14532D] dark:text-emerald-300 mb-3">
                  Your strongest topics
                </h2>
                <div className="divide-y divide-dashed divide-[#15803D]/25 dark:divide-stone-700 text-sm">
                  {skills.strongestAreas.map((t) => (
                    <div key={t.topic} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-[#1C1917] dark:text-[#F5F0E8]">{t.topic}</p>
                        <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 tabular-nums">
                          {t.questionsAnswered} question{t.questionsAnswered === 1 ? '' : 's'}
                        </p>
                      </div>
                      <span className="font-typewriter font-semibold text-[#14532D] dark:text-emerald-300 tabular-nums">
                        {t.averageScore.toFixed(1)}/10
                      </span>
                    </div>
                  ))}
                </div>
              </SketchCard>

              <SketchCard wash="terracotta" rotate="right" variant="b" className="p-6">
                <h2 className="font-hand text-2xl font-bold text-[#9A3412] dark:text-orange-300 mb-3">
                  Worth revising next
                </h2>
                <div className="divide-y divide-dashed divide-[#C2410C]/25 dark:divide-stone-700 text-sm">
                  {skills.weakestAreas.map((t) => (
                    <div key={t.topic} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-[#1C1917] dark:text-[#F5F0E8]">{t.topic}</p>
                        <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400 tabular-nums">
                          {t.questionsAnswered} question{t.questionsAnswered === 1 ? '' : 's'}
                        </p>
                      </div>
                      <span className="font-typewriter font-semibold text-[#9A3412] dark:text-orange-300 tabular-nums">
                        {t.averageScore.toFixed(1)}/10
                      </span>
                    </div>
                  ))}
                </div>
              </SketchCard>
            </div>
          )}
        </div>
      )}
    </WorkspaceLayout>
  );
}
