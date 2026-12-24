import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import {
  AlertBanner,
  Button,
  ConfirmModal,
  EmptyState,
  PageLoader,
  inputClass,
} from '../components/common/UI';
import { SketchCard } from '../components/sketch/SketchKit';
import {
  formatDateShort,
  formatDuration,
  formatStatusLabel,
  scoreToneClass,
} from '../utils/format';
import type { Interview } from '../types/api';

export function InterviewHistoryPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState<Interview | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get<{ success: true; data: { interviews: Interview[] } }>(
          '/interviews'
        );
        if (active) setInterviews(res.data.data.interviews);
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

  const filtered = useMemo(() => {
    return interviews.filter((i) => {
      if (typeFilter !== 'all' && i.interviewType !== typeFilter) return false;
      if (difficultyFilter !== 'all' && i.difficulty !== difficultyFilter) return false;
      if (
        statusFilter === 'completed' &&
        i.status !== 'report_generated' &&
        i.status !== 'completed'
      )
        return false;
      if (statusFilter === 'active' && i.status !== 'in_progress' && i.status !== 'paused')
        return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          i.targetRole.toLowerCase().includes(q) ||
          i.interviewType.toLowerCase().includes(q) ||
          i.difficulty.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [interviews, query, typeFilter, difficultyFilter, statusFilter]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await api.delete(`/interviews/${deleteTarget.id}`);
      setInterviews((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <WorkspaceLayout
      title="Past Sessions"
      breadcrumb="notebook / history"
      actions={
        <Link to="/interview/setup">
          <Button size="sm">New interview →</Button>
        </Link>
      }
    >
      <div className="space-y-6">
        {error && <AlertBanner tone="error" message={error} onDismiss={() => setError(null)} />}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]" />
            <input
              type="text"
              placeholder="Search role or format..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className={`${inputClass} pl-9`}
            />
          </div>

          <select
            className={inputClass}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by interview type"
          >
            <option value="all">All types</option>
            <option value="Technical">Technical</option>
            <option value="Coding">Coding</option>
            <option value="Behavioral">Behavioral</option>
            <option value="HR">HR</option>
          </select>

          <select
            className={inputClass}
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            aria-label="Filter by difficulty"
          >
            <option value="all">All difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            className={inputClass}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed &amp; reported</option>
            <option value="active">Open / paused</option>
          </select>
        </div>

        {loading ? (
          <PageLoader label="Flipping through past pages..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={
              interviews.length === 0
                ? 'Your notebook is still empty.'
                : 'No matching pages found.'
            }
            description={
              interviews.length === 0
                ? 'Start your first interview to build a searchable log of sessions and annotated reports.'
                : 'Clear a filter or adjust your search phrase to see other practice sessions.'
            }
            action={
              interviews.length === 0 ? (
                <Link to="/interview/setup">
                  <Button>Start your first interview →</Button>
                </Link>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery('');
                    setTypeFilter('all');
                    setDifficultyFilter('all');
                    setStatusFilter('all');
                  }}
                >
                  Reset filters
                </Button>
              )
            }
          />
        ) : (
          <SketchCard className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b-[1.5px] border-[#292524]/60 dark:border-stone-700 bg-[#F0ECE2]/75 dark:bg-stone-800/70 font-typewriter text-[11px] text-[#44403C] dark:text-stone-300">
                  <tr>
                    <th className="px-4 py-3.5">Role &amp; format</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5">Time</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Score</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-stone-300 dark:divide-stone-700">
                  {filtered.map((session) => (
                    <tr
                      key={session.id}
                      className="hover:bg-[#FEF9C3]/25 dark:hover:bg-stone-800/35 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#1C1917] dark:text-[#F5F0E8]">
                          {session.targetRole}
                        </p>
                        <p className="font-typewriter text-[11px] text-[#57534E] dark:text-stone-400">
                          {session.interviewType} · {session.difficulty} · {session.language}
                          {session.resumeBased ? ' · PDF' : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-typewriter text-xs text-[#57534E] dark:text-stone-400 whitespace-nowrap tabular-nums">
                        {formatDateShort(session.startedAt)}
                      </td>
                      <td className="px-4 py-3.5 font-typewriter text-xs text-[#57534E] dark:text-stone-400 whitespace-nowrap tabular-nums">
                        {formatDuration(session.elapsedSeconds)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#292524] dark:text-stone-300 whitespace-nowrap">
                        {formatStatusLabel(session.status)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-typewriter text-sm font-semibold whitespace-nowrap tabular-nums">
                        {typeof session.overallScore === 'number' ? (
                          <span className={scoreToneClass(session.overallScore)}>
                            {session.overallScore.toFixed(1)}/10
                          </span>
                        ) : (
                          <span className="text-stone-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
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
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(session)}
                            className="p-1 text-stone-400 hover:text-[#B91C1C] dark:hover:text-red-400"
                            aria-label={`Delete ${session.targetRole} session`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SketchCard>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Tear out this page?"
        description="This permanently removes the session, its questions, submitted answers, and report sheet."
        confirmLabel="Delete session"
        tone="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </WorkspaceLayout>
  );
}
