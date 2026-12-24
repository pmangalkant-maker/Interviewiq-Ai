import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, getApiErrorMessage } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import {
  AlertBanner,
  Button,
  EmptyState,
  Field,
  PageLoader,
  inputClass,
} from '../components/common/UI';
import {
  HandwrittenAnnotation,
  PaperBadge,
  PaperPanel,
  PencilDivider,
  SketchCard,
} from '../components/sketch/SketchKit';
import { formatDateShort } from '../utils/format';
import type {
  DifficultyLevel,
  InterviewTemplate,
  InterviewType,
  QuestionBankItem,
  User,
} from '../types/api';

type AdminSection = 'overview' | 'users' | 'questions' | 'templates' | 'analytics';

interface PlatformAnalytics {
  totals: {
    users: number;
    interviews: number;
    completedReports: number;
    questionBankItems: number;
    templates: number;
    averageScore: number;
  };
  byRole: Array<{ role: string; count: number }>;
  byType: Array<{ type: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
}

interface HealthInfo {
  storage: string;
  aiProvider: string;
}

const tooltipStyle = {
  backgroundColor: '#FFFDF9',
  border: '1.5px solid #1C1917',
  borderRadius: '8px 4px 7px 5px',
  boxShadow: '3px 3px 0px rgba(28, 25, 23, 0.16)',
  color: '#1C1917',
  fontSize: '12px',
  fontFamily: '"IBM Plex Mono", monospace',
};

export function AdminPortalPage({ section }: { section: AdminSection }) {
  const { user, setSession } = useAuthStore();
  const [bootstrap, setBootstrap] = useState<{
    hasAdmin: boolean;
    envPasscodeConfigured: boolean;
    canClaim: boolean;
  } | null>(null);
  const [claimPassword, setClaimPassword] = useState('');
  const [claiming, setClaiming] = useState(false);

  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [questions, setQuestions] = useState<QuestionBankItem[]>([]);
  const [templates, setTemplates] = useState<InterviewTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  // New question form
  const [qRole, setQRole] = useState('Full Stack Developer');
  const [qType, setQType] = useState<InterviewType>('Technical');
  const [qDiff, setQDiff] = useState<DifficultyLevel>('Intermediate');
  const [qCategory, setQCategory] = useState('');
  const [qText, setQText] = useState('');
  const [qConcepts, setQConcepts] = useState('');

  // New template form
  const [tName, setTName] = useState('');
  const [tRole, setTRole] = useState('Full Stack Developer');
  const [tType, setTType] = useState<InterviewType>('Technical');
  const [tDiff, setTDiff] = useState<DifficultyLevel>('Intermediate');
  const [tDur, setTDur] = useState(30);
  const [tCount, setTCount] = useState(6);
  const [tDesc, setTDesc] = useState('');

  const loadBootstrapAndHealth = async () => {
    try {
      const [bRes, hRes] = await Promise.all([
        api.get<{
          success: true;
          data: { hasAdmin: boolean; envPasscodeConfigured: boolean; canClaim: boolean };
        }>('/admin/bootstrap-status'),
        api.get<{ success: true; data: HealthInfo }>('/health'),
      ]);
      setBootstrap(bRes.data.data);
      setHealth(hRes.data.data);
    } catch {
      // ignore
    }
  };

  const loadAdminData = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      await loadBootstrapAndHealth();
      if (user?.role !== 'admin') {
        setLoading(false);
        return;
      }

      if (section === 'overview' || section === 'analytics') {
        const res = await api.get<{ success: true; data: PlatformAnalytics }>('/admin/analytics');
        setAnalytics(res.data.data);
      } else if (section === 'users') {
        const res = await api.get<{ success: true; data: { users: User[] } }>('/admin/users');
        setUsers(res.data.data.users);
      } else if (section === 'questions') {
        const res = await api.get<{ success: true; data: { questions: QuestionBankItem[] } }>(
          '/admin/questions'
        );
        setQuestions(res.data.data.questions);
      } else if (section === 'templates') {
        const res = await api.get<{ success: true; data: { templates: InterviewTemplate[] } }>(
          '/admin/templates'
        );
        setTemplates(res.data.data.templates);
      }
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, user?.role]);

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setClaiming(true);
    try {
      const res = await api.post<{ success: true; data: { user: User; token: string } }>(
        '/admin/claim',
        { password: claimPassword }
      );
      setSession(res.data.data.user, res.data.data.token);
      setClaimPassword('');
      setFeedback({ tone: 'success', message: 'Admin access granted for this workspace.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    } finally {
      setClaiming(false);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const expectedConcepts = qConcepts
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (expectedConcepts.length === 0) {
      setFeedback({ tone: 'error', message: 'Provide at least one expected concept.' });
      return;
    }
    try {
      const res = await api.post<{ success: true; data: { question: QuestionBankItem } }>(
        '/admin/questions',
        {
          targetRole: qRole,
          interviewType: qType,
          difficulty: qDiff,
          category: qCategory,
          questionText: qText,
          expectedConcepts,
        }
      );
      setQuestions((prev) => [res.data.data.question, ...prev]);
      setQCategory('');
      setQText('');
      setQConcepts('');
      setFeedback({ tone: 'success', message: 'Question added to the bank.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    try {
      await api.delete(`/admin/questions/${id}`);
      setQuestions((prev) => prev.filter((q) => q.id !== id));
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await api.post<{ success: true; data: { template: InterviewTemplate } }>(
        '/admin/templates',
        {
          name: tName,
          targetRole: tRole,
          interviewType: tType,
          difficulty: tDiff,
          durationMinutes: tDur,
          questionCount: tCount,
          description: tDesc,
        }
      );
      setTemplates((prev) => [res.data.data.template, ...prev]);
      setTName('');
      setTDesc('');
      setFeedback({ tone: 'success', message: 'Interview template created.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    try {
      await api.delete(`/admin/templates/${id}`);
      setTemplates((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    }
  };

  const titles: Record<AdminSection, string> = {
    overview: 'Admin Overview',
    users: 'User Management',
    questions: 'Question Bank',
    templates: 'Interview Templates',
    analytics: 'Platform Analytics',
  };

  const difficultyTone = (diff: DifficultyLevel) => {
    if (diff === 'Beginner') return 'green' as const;
    if (diff === 'Advanced') return 'terracotta' as const;
    return 'yellow' as const;
  };

  // First-run claim or access denied gate for non-admin users
  if (user?.role !== 'admin') {
    return (
      <WorkspaceLayout title="Admin Desk" breadcrumb="Administration">
        <div className="max-w-lg space-y-6">
          {feedback && (
            <AlertBanner
              tone={feedback.tone}
              message={feedback.message}
              onDismiss={() => setFeedback(null)}
            />
          )}

          {bootstrap?.canClaim ? (
            <SketchCard wash="yellow" strong className="p-6">
              <form onSubmit={handleClaimAdmin} className="space-y-4">
                <div>
                  <HandwrittenAnnotation className="text-lg">
                    one-time setup
                  </HandwrittenAnnotation>
                  <h2 className="mt-1 font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                    {bootstrap.envPasscodeConfigured
                      ? 'Enter administrator passcode'
                      : 'Claim initial admin access'}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-stone-300">
                    {bootstrap.envPasscodeConfigured
                      ? 'This instance has an ADMIN_PASSCODE configured. Enter it below to unlock administrator tools on your signed-in account.'
                      : 'No administrator account has been claimed on this instance yet. Confirm a password (minimum 8 characters) to grant admin access to your current account. This one-time setup locks immediately once claimed.'}
                  </p>
                </div>
                <PencilDivider />
                <Field
                  label={
                    bootstrap.envPasscodeConfigured ? 'Admin passcode' : 'Confirm admin password'
                  }
                  htmlFor="admin-claim-pw"
                >
                  <input
                    id="admin-claim-pw"
                    type="password"
                    required
                    minLength={bootstrap.envPasscodeConfigured ? 1 : 8}
                    className={inputClass}
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                  />
                </Field>
                <Button type="submit" disabled={claiming}>
                  {claiming ? 'Verifying...' : 'Unlock Admin Desk'}
                </Button>
              </form>
            </SketchCard>
          ) : (
            <EmptyState
              title="Administrator role required"
              description="This section is restricted to platform administrators. Return to your candidate notebook to continue practicing."
              action={
                <Link to="/dashboard">
                  <Button variant="outline">Back to Dashboard</Button>
                </Link>
              }
            />
          )}
        </div>
      </WorkspaceLayout>
    );
  }

  return (
    <WorkspaceLayout title={titles[section]} breadcrumb={`Administration / ${titles[section]}`}>
      <div className="space-y-6">
        {feedback && (
          <AlertBanner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        )}

        {loading ? (
          <PageLoader label="Flipping to the admin ledger..." />
        ) : (
          <>
            {(section === 'overview' || section === 'analytics') && analytics && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  <SketchCard wash="sheet" variant="a" className="p-5">
                    <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">
                      Registered users
                    </p>
                    <p className="mt-2 font-typewriter text-3xl font-semibold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
                      {analytics.totals.users}
                    </p>
                  </SketchCard>

                  <SketchCard wash="blue" variant="b" className="p-5">
                    <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-300">
                      Total interviews
                    </p>
                    <p className="mt-2 font-typewriter text-3xl font-semibold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
                      {analytics.totals.interviews}
                    </p>
                  </SketchCard>

                  <SketchCard wash="green" variant="a" className="p-5">
                    <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-300">
                      Completed reports
                    </p>
                    <p className="mt-2 font-typewriter text-3xl font-semibold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
                      {analytics.totals.completedReports}
                    </p>
                  </SketchCard>

                  <SketchCard wash="yellow" variant="b" className="p-5">
                    <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-300">
                      Average score
                    </p>
                    <p className="mt-2 font-typewriter text-3xl font-semibold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
                      {analytics.totals.completedReports > 0
                        ? `${analytics.totals.averageScore.toFixed(1)}/10`
                        : '—'}
                    </p>
                  </SketchCard>

                  <SketchCard wash="beige" variant="a" className="p-5">
                    <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-300">
                      Question bank items
                    </p>
                    <p className="mt-2 font-typewriter text-3xl font-semibold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
                      {analytics.totals.questionBankItems}
                    </p>
                  </SketchCard>

                  <SketchCard wash="terracotta" variant="b" className="p-5">
                    <p className="font-typewriter text-xs text-[#57534E] dark:text-stone-300">
                      Active templates
                    </p>
                    <p className="mt-2 font-typewriter text-3xl font-semibold text-[#1C1917] dark:text-[#F5F0E8] tabular-nums">
                      {analytics.totals.templates}
                    </p>
                  </SketchCard>
                </div>

                {health && section === 'overview' && (
                  <PaperPanel className="px-5 py-4 flex flex-wrap items-center gap-x-8 gap-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">
                        Storage backend:
                      </span>
                      <PaperBadge tone="beige">
                        {health.storage === 'mongodb'
                          ? 'MongoDB (Mongoose)'
                          : 'Local persistent store'}
                      </PaperBadge>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-typewriter text-xs text-[#57534E] dark:text-stone-400">
                        AI provider:
                      </span>
                      <PaperBadge tone={health.aiProvider === 'none' ? 'yellow' : 'green'}>
                        {health.aiProvider === 'none' ? 'Not configured' : health.aiProvider}
                      </PaperBadge>
                    </div>
                  </PaperPanel>
                )}

                {analytics.byType.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <SketchCard wash="sheet" className="p-6">
                      <div className="mb-4 flex items-baseline justify-between gap-2">
                        <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                          Sessions by interview type
                        </h2>
                        <span className="font-typewriter text-[11px] text-[#78716C] dark:text-stone-400">
                          count
                        </span>
                      </div>
                      <div className="h-60">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={analytics.byType}>
                            <CartesianGrid strokeDasharray="4 4" stroke="#D6D3D1" />
                            <XAxis
                              dataKey="type"
                              tick={{ fontSize: 11, fill: '#57534E', fontFamily: 'IBM Plex Mono' }}
                              stroke="#44403C"
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fontSize: 11, fill: '#57534E', fontFamily: 'IBM Plex Mono' }}
                              stroke="#44403C"
                            />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Bar
                              dataKey="count"
                              fill="#C2410C"
                              stroke="#1C1917"
                              strokeWidth={1.5}
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </SketchCard>

                    <SketchCard wash="sheet" variant="b" className="p-6">
                      <div className="mb-4 flex items-baseline justify-between gap-2">
                        <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                          Sessions by role
                        </h2>
                        <span className="font-typewriter text-[11px] text-[#78716C] dark:text-stone-400">
                          count
                        </span>
                      </div>
                      <div className="h-60">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={analytics.byRole}>
                            <CartesianGrid strokeDasharray="4 4" stroke="#D6D3D1" />
                            <XAxis
                              dataKey="role"
                              tick={{ fontSize: 10, fill: '#57534E', fontFamily: 'IBM Plex Mono' }}
                              stroke="#44403C"
                            />
                            <YAxis
                              allowDecimals={false}
                              tick={{ fontSize: 11, fill: '#57534E', fontFamily: 'IBM Plex Mono' }}
                              stroke="#44403C"
                            />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Bar
                              dataKey="count"
                              fill="#292524"
                              stroke="#1C1917"
                              strokeWidth={1.5}
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </SketchCard>
                  </div>
                )}
              </div>
            )}

            {section === 'users' && (
              users.length === 0 ? (
                <EmptyState
                  title="No candidates yet"
                  description="Registered candidate accounts will appear in this ledger as people join."
                />
              ) : (
                <SketchCard wash="sheet" className="overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b-2 border-dashed border-[#A8A29E] dark:border-stone-700 bg-[#F0ECE2]/60 dark:bg-stone-800/60 font-typewriter text-xs text-[#57534E] dark:text-stone-400">
                        <tr>
                          <th className="px-4 py-3.5 font-medium">User</th>
                          <th className="px-4 py-3.5 font-medium">Target role</th>
                          <th className="px-4 py-3.5 font-medium">Role</th>
                          <th className="px-4 py-3.5 font-medium text-right">Sessions</th>
                          <th className="px-4 py-3.5 font-medium text-right">Joined</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dashed divide-[#D6D3D1] dark:divide-stone-700">
                        {users.map((u) => (
                          <tr
                            key={u.id}
                            className="hover:bg-[#FEF9C3]/25 dark:hover:bg-stone-800/40 transition-colors"
                          >
                            <td className="px-4 py-3.5">
                              <p className="font-medium text-[#1C1917] dark:text-[#F5F0E8]">
                                {u.name}
                              </p>
                              <p className="font-typewriter text-[11px] text-[#78716C] dark:text-stone-400">
                                {u.email}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-[#57534E] dark:text-stone-300">
                              {u.targetRole}
                            </td>
                            <td className="px-4 py-3.5">
                              <PaperBadge tone={u.role === 'admin' ? 'terracotta' : 'beige'}>
                                {u.role}
                              </PaperBadge>
                            </td>
                            <td className="px-4 py-3.5 text-right font-typewriter tabular-nums text-[#1C1917] dark:text-stone-100">
                              {u.interviewCount || 0}
                            </td>
                            <td className="px-4 py-3.5 text-right font-typewriter text-xs text-[#78716C] dark:text-stone-400 tabular-nums whitespace-nowrap">
                              {formatDateShort(u.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </SketchCard>
              )
            )}

            {section === 'questions' && (
              <div className="space-y-6">
                <SketchCard wash="yellow" className="p-6">
                  <form onSubmit={handleCreateQuestion} className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                        Add question to bank
                      </h2>
                      <HandwrittenAnnotation className="text-base">
                        saved straight to the rubric
                      </HandwrittenAnnotation>
                    </div>
                    <PencilDivider />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <Field label="Target role" htmlFor="qb-role">
                        <input
                          id="qb-role"
                          className={inputClass}
                          value={qRole}
                          onChange={(e) => setQRole(e.target.value)}
                          required
                        />
                      </Field>
                      <Field label="Type" htmlFor="qb-type">
                        <select
                          id="qb-type"
                          className={inputClass}
                          value={qType}
                          onChange={(e) => setQType(e.target.value as InterviewType)}
                        >
                          <option value="Technical">Technical</option>
                          <option value="Coding">Coding</option>
                          <option value="Behavioral">Behavioral</option>
                          <option value="HR">HR</option>
                        </select>
                      </Field>
                      <Field label="Difficulty" htmlFor="qb-diff">
                        <select
                          id="qb-diff"
                          className={inputClass}
                          value={qDiff}
                          onChange={(e) => setQDiff(e.target.value as DifficultyLevel)}
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </select>
                      </Field>
                      <Field label="Category" htmlFor="qb-cat">
                        <input
                          id="qb-cat"
                          className={inputClass}
                          placeholder="e.g., Indexing"
                          value={qCategory}
                          onChange={(e) => setQCategory(e.target.value)}
                          required
                        />
                      </Field>
                    </div>
                    <Field label="Question prompt" htmlFor="qb-text">
                      <textarea
                        id="qb-text"
                        rows={3}
                        className={inputClass}
                        value={qText}
                        onChange={(e) => setQText(e.target.value)}
                        required
                      />
                    </Field>
                    <Field label="Expected concepts (comma separated)" htmlFor="qb-concepts">
                      <input
                        id="qb-concepts"
                        className={inputClass}
                        placeholder="B-tree index, Query selectivity, Covering index"
                        value={qConcepts}
                        onChange={(e) => setQConcepts(e.target.value)}
                        required
                      />
                    </Field>
                    <Button type="submit" size="sm">
                      <Plus className="h-4 w-4" />
                      <span>Add Question</span>
                    </Button>
                  </form>
                </SketchCard>

                {questions.length === 0 ? (
                  <EmptyState
                    title="Question bank is empty"
                    description="Add your first role-specific question above to seed interview sessions."
                  />
                ) : (
                  <SketchCard wash="sheet" className="divide-y divide-dashed divide-[#D6D3D1] dark:divide-stone-700 overflow-hidden">
                    {questions.map((q) => (
                      <div
                        key={q.id}
                        className="p-5 flex items-start justify-between gap-4 hover:bg-[#FEF9C3]/20 dark:hover:bg-stone-800/40 transition-colors"
                      >
                        <div className="space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PaperBadge tone="blue">{q.targetRole}</PaperBadge>
                            <PaperBadge tone="beige">{q.interviewType}</PaperBadge>
                            <PaperBadge tone={difficultyTone(q.difficulty)}>
                              {q.difficulty}
                            </PaperBadge>
                            <PaperBadge tone="beige">{q.category}</PaperBadge>
                          </div>
                          <p className="text-sm font-medium text-[#1C1917] dark:text-[#F5F0E8] leading-relaxed">
                            {q.questionText}
                          </p>
                          <p className="font-typewriter text-[11px] text-[#78716C] dark:text-stone-400">
                            Expected: {q.expectedConcepts.join(' · ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-2 rounded border border-transparent text-[#78716C] hover:text-[#B91C1C] hover:border-[#B91C1C]/40 hover:bg-[#FEE2E2]/40 dark:hover:text-red-400 shrink-0 transition-colors"
                          aria-label="Delete question"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </SketchCard>
                )}
              </div>
            )}

            {section === 'templates' && (
              <div className="space-y-6">
                <SketchCard wash="beige" className="p-6">
                  <form onSubmit={handleCreateTemplate} className="space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                        Create interview template
                      </h2>
                      <HandwrittenAnnotation className="text-base">
                        quick-start preset
                      </HandwrittenAnnotation>
                    </div>
                    <PencilDivider />
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <Field label="Template name" htmlFor="tpl-name">
                        <input
                          id="tpl-name"
                          className={inputClass}
                          value={tName}
                          onChange={(e) => setTName(e.target.value)}
                          required
                        />
                      </Field>
                      <Field label="Target role" htmlFor="tpl-role">
                        <input
                          id="tpl-role"
                          className={inputClass}
                          value={tRole}
                          onChange={(e) => setTRole(e.target.value)}
                          required
                        />
                      </Field>
                      <Field label="Type" htmlFor="tpl-type">
                        <select
                          id="tpl-type"
                          className={inputClass}
                          value={tType}
                          onChange={(e) => setTType(e.target.value as InterviewType)}
                        >
                          <option value="Technical">Technical</option>
                          <option value="Coding">Coding</option>
                          <option value="Behavioral">Behavioral</option>
                          <option value="HR">HR</option>
                        </select>
                      </Field>
                      <Field label="Difficulty" htmlFor="tpl-diff">
                        <select
                          id="tpl-diff"
                          className={inputClass}
                          value={tDiff}
                          onChange={(e) => setTDiff(e.target.value as DifficultyLevel)}
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                        </select>
                      </Field>
                      <Field label="Duration (minutes)" htmlFor="tpl-dur">
                        <select
                          id="tpl-dur"
                          className={inputClass}
                          value={tDur}
                          onChange={(e) => setTDur(Number(e.target.value))}
                        >
                          <option value={15}>15</option>
                          <option value={30}>30</option>
                          <option value={45}>45</option>
                          <option value={60}>60</option>
                        </select>
                      </Field>
                      <Field label="Question count" htmlFor="tpl-cnt">
                        <input
                          id="tpl-cnt"
                          type="number"
                          min={3}
                          max={20}
                          className={inputClass}
                          value={tCount}
                          onChange={(e) => setTCount(Number(e.target.value))}
                          required
                        />
                      </Field>
                    </div>
                    <Field label="Description" htmlFor="tpl-desc">
                      <input
                        id="tpl-desc"
                        className={inputClass}
                        value={tDesc}
                        onChange={(e) => setTDesc(e.target.value)}
                        required
                      />
                    </Field>
                    <Button type="submit" size="sm">
                      <Plus className="h-4 w-4" />
                      <span>Create Template</span>
                    </Button>
                  </form>
                </SketchCard>

                {templates.length === 0 ? (
                  <EmptyState
                    title="No templates drafted"
                    description="Create a reusable preset above so candidates can launch focused mock interviews in one click."
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {templates.map((tpl, idx) => (
                      <SketchCard
                        key={tpl.id}
                        wash={idx % 2 === 0 ? 'sheet' : 'blue'}
                        variant={idx % 2 === 0 ? 'a' : 'b'}
                        className="p-5 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-2 min-w-0">
                          <h3 className="font-hand text-2xl font-bold leading-snug text-[#1C1917] dark:text-[#F5F0E8]">
                            {tpl.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <PaperBadge tone="beige">{tpl.targetRole}</PaperBadge>
                            <PaperBadge tone="yellow">{tpl.interviewType}</PaperBadge>
                            <PaperBadge tone={difficultyTone(tpl.difficulty)}>
                              {tpl.difficulty}
                            </PaperBadge>
                          </div>
                          <p className="font-typewriter text-[11px] text-[#78716C] dark:text-stone-400">
                            {tpl.durationMinutes} min · {tpl.questionCount} questions
                          </p>
                          <p className="text-sm text-[#57534E] dark:text-stone-300 leading-relaxed">
                            {tpl.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl.id)}
                          className="p-2 rounded border border-transparent text-[#78716C] hover:text-[#B91C1C] hover:border-[#B91C1C]/40 hover:bg-[#FEE2E2]/40 dark:hover:text-red-400 shrink-0 transition-colors"
                          aria-label="Delete template"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </SketchCard>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </WorkspaceLayout>
  );
}
