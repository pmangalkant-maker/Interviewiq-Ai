import { useState } from 'react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import {
  AlertBanner,
  Button,
  ConfirmModal,
  Field,
  inputClass,
} from '../components/common/UI';
import { SketchCard } from '../components/sketch/SketchKit';
import type { InterviewLanguage, User } from '../types/api';

export function SettingsPage() {
  const { user, setUser, theme, setTheme } = useAuthStore();
  const [defaultLang, setDefaultLang] = useState<InterviewLanguage>(
    user?.preferredLanguage || 'English'
  );
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingLang, setSavingLang] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  const handleSaveLanguage = async () => {
    setFeedback(null);
    setSavingLang(true);
    try {
      const res = await api.patch<{ success: true; data: { user: User } }>('/users/profile', {
        preferredLanguage: defaultLang,
      });
      setUser(res.data.data.user);
      setFeedback({ tone: 'success', message: 'Default interview language updated.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    } finally {
      setSavingLang(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setChangingPw(true);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ tone: 'success', message: 'Password updated successfully.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    } finally {
      setChangingPw(false);
    }
  };

  const handleClearData = async () => {
    setFeedback(null);
    setClearing(true);
    try {
      const res = await api.delete<{ success: true; data: { message: string; user: User | null } }>(
        '/users/data'
      );
      if (res.data.data.user) setUser(res.data.data.user);
      setClearModalOpen(false);
      setFeedback({ tone: 'success', message: res.data.data.message });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    } finally {
      setClearing(false);
    }
  };

  return (
    <WorkspaceLayout title="Settings" breadcrumb="notebook / preferences">
      <div className="max-w-2xl space-y-6">
        {feedback && (
          <AlertBanner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        )}

        <SketchCard className="p-6 space-y-4">
          <div>
            <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Paper theme
            </h2>
            <p className="text-xs text-[#57534E] dark:text-stone-400 mt-0.5">
              Switch between warm daylight paper and night desk lamp mode.
            </p>
          </div>
          <div className="inline-flex gap-2">
            {([
              { id: 'light', label: 'Warm paper' },
              { id: 'dark', label: 'Night desk' },
            ] as const).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setTheme(mode.id)}
                style={{ borderRadius: '8px 3px 7px 4px' }}
                className={`border-[1.5px] px-4 py-2 text-sm font-medium transition-colors ${
                  theme === mode.id
                    ? 'border-[#1C1917] bg-[#FEF9C3] text-[#1C1917] shadow-[2px_2px_0px_#1C1917] dark:border-orange-400 dark:bg-orange-600 dark:text-white'
                    : 'border-[#44403C]/65 dark:border-stone-600 bg-[#FFFDF9] dark:bg-[#1E1B18] text-[#44403C] dark:text-stone-300'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </SketchCard>

        <SketchCard variant="b" className="p-6 space-y-4">
          <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
            Default interview language
          </h2>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-56">
              <Field label="Language" htmlFor="settings-lang">
                <select
                  id="settings-lang"
                  className={inputClass}
                  value={defaultLang}
                  onChange={(e) => setDefaultLang(e.target.value as InterviewLanguage)}
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Hinglish">Hinglish</option>
                </select>
              </Field>
            </div>
            <Button onClick={handleSaveLanguage} disabled={savingLang}>
              {savingLang ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </SketchCard>

        <SketchCard className="p-6">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <h2 className="font-hand text-2xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
              Security &amp; password
            </h2>
            <Field label="Current password" htmlFor="cur-pw">
              <input
                id="cur-pw"
                type="password"
                required
                className={inputClass}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </Field>
            <Field label="New password" htmlFor="new-pw" hint="Minimum 8 characters">
              <input
                id="new-pw"
                type="password"
                required
                minLength={8}
                className={inputClass}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </Field>
            <Button type="submit" disabled={changingPw}>
              {changingPw ? 'Updating...' : 'Update password'}
            </Button>
          </form>
        </SketchCard>

        <SketchCard wash="terracotta" variant="b" className="p-6 space-y-3">
          <h2 className="font-hand text-2xl font-bold text-[#9A3412] dark:text-red-300">
            Clear my notebook data
          </h2>
          <p className="text-sm text-[#44403C] dark:text-stone-300">
            Permanently remove all of your interview sessions, answers, reports, and extracted
            resume text from this server.
          </p>
          <div className="pt-1">
            <Button variant="danger" size="sm" onClick={() => setClearModalOpen(true)}>
              Delete my practice data
            </Button>
          </div>
        </SketchCard>
      </div>

      <ConfirmModal
        open={clearModalOpen}
        title="Erase all practice pages?"
        description="This permanently deletes every interview session, answer transcript, report sheet, and resume stored under your account. Your login stays active."
        confirmLabel="Erase everything"
        tone="danger"
        loading={clearing}
        onCancel={() => setClearModalOpen(false)}
        onConfirm={handleClearData}
      />
    </WorkspaceLayout>
  );
}
