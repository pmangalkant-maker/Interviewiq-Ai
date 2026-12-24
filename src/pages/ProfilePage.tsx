import { useEffect, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { AlertBanner, Button, Field, inputClass } from '../components/common/UI';
import { SketchCard } from '../components/sketch/SketchKit';
import type { ExperienceLevel, InterviewLanguage, User } from '../types/api';

const ROLE_OPTIONS = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'MERN Stack Developer',
  'AI/ML Engineer',
  'Software Development Engineer',
  'Data Analyst',
  'General HR Interview',
];

export function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const [name, setName] = useState(user?.name || '');
  const [education, setEducation] = useState(user?.education || '');
  const [skillsText, setSkillsText] = useState(user?.skills.join(', ') || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    user?.experienceLevel || 'Student / Fresher'
  );
  const [preferredLanguage, setPreferredLanguage] = useState<InterviewLanguage>(
    user?.preferredLanguage || 'English'
  );
  const [careerGoal, setCareerGoal] = useState(user?.careerGoal || '');

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(user?.resumeConsent || false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(
    null
  );

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setEducation(user.education);
    setSkillsText(user.skills.join(', '));
    setTargetRole(user.targetRole);
    setExperienceLevel(user.experienceLevel);
    setPreferredLanguage(user.preferredLanguage);
    setCareerGoal(user.careerGoal);
    setConsent(user.resumeConsent);
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.patch<{ success: true; data: { user: User } }>('/users/profile', {
        name,
        education,
        skills,
        targetRole,
        experienceLevel,
        preferredLanguage,
        careerGoal,
      });
      setUser(res.data.data.user);
      setFeedback({ tone: 'success', message: 'Notebook profile updated.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleUploadResume = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!resumeFile) {
      setFeedback({ tone: 'error', message: 'Select a PDF resume file first.' });
      return;
    }
    if (!consent) {
      setFeedback({
        tone: 'error',
        message: 'Confirm consent to store extracted resume text before uploading.',
      });
      return;
    }

    const formData = new FormData();
    formData.append('resume', resumeFile);
    formData.append('consent', 'true');

    setUploading(true);
    try {
      const res = await api.post<{ success: true; data: { user: User } }>(
        '/users/resume',
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setUser(res.data.data.user);
      setResumeFile(null);
      setFeedback({
        tone: 'success',
        message: 'Resume parsed and clipped to your profile.',
      });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResume = async () => {
    setFeedback(null);
    try {
      const res = await api.delete<{ success: true; data: { user: User } }>('/users/resume');
      setUser(res.data.data.user);
      setConsent(false);
      setFeedback({ tone: 'success', message: 'Resume removed from your notebook.' });
    } catch (err) {
      setFeedback({ tone: 'error', message: getApiErrorMessage(err) });
    }
  };

  return (
    <WorkspaceLayout title="Profile & Resume" breadcrumb="notebook / cover details">
      <div className="space-y-8">
        {feedback && (
          <AlertBanner
            tone={feedback.tone}
            message={feedback.message}
            onDismiss={() => setFeedback(null)}
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Profile Form Sheet */}
          <SketchCard className="lg:col-span-7 p-6 sm:p-7">
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                  About you
                </h2>
                <p className="text-xs text-[#57534E] dark:text-stone-400">
                  Helps tune question depth, role framing, and follow-up style.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Full name" htmlFor="p-name">
                  <input
                    id="p-name"
                    className={inputClass}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Email" htmlFor="p-email">
                  <input
                    id="p-email"
                    className={`${inputClass} opacity-65`}
                    value={user?.email || ''}
                    disabled
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Target role" htmlFor="p-role">
                  <select
                    id="p-role"
                    className={inputClass}
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Experience level" htmlFor="p-exp">
                  <select
                    id="p-exp"
                    className={inputClass}
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                  >
                    <option value="Student / Fresher">Student / Fresher</option>
                    <option value="0-2 Years">0-2 Years</option>
                    <option value="2-5 Years">2-5 Years</option>
                    <option value="5+ Years">5+ Years</option>
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Education" htmlFor="p-edu">
                  <input
                    id="p-edu"
                    className={inputClass}
                    placeholder="B.Tech Computer Science, 2026"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                  />
                </Field>
                <Field label="Preferred language" htmlFor="p-lang">
                  <select
                    id="p-lang"
                    className={inputClass}
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value as InterviewLanguage)}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Hinglish">Hinglish</option>
                  </select>
                </Field>
              </div>

              <Field
                label="Skills"
                htmlFor="p-skills"
                hint="Comma-separated (e.g., React, Node.js, MongoDB, TypeScript)"
              >
                <input
                  id="p-skills"
                  className={inputClass}
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, Express, MongoDB, DSA"
                />
              </Field>

              <Field label="Career goal" htmlFor="p-goal">
                <textarea
                  id="p-goal"
                  rows={3}
                  className={inputClass}
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  placeholder="Prepare for full-stack SDE placement interviews over the next 8 weeks."
                />
              </Field>

              <div className="pt-1">
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save profile notes'}
                </Button>
              </div>
            </form>
          </SketchCard>

          {/* Clipped Resume Sheet */}
          <SketchCard wash="yellow" rotate="right" variant="b" className="lg:col-span-5 p-6 space-y-5">
            <div>
              <h2 className="font-hand text-3xl font-bold text-[#1C1917] dark:text-[#F5F0E8]">
                Clip your resume
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#44403C] dark:text-stone-300">
                Upload a text-selectable PDF (up to 5 MB). Extracted text stays private and is
                treated strictly as untrusted data when crafting questions.
              </p>
            </div>

            {user?.hasResume && user.resumeSummary && (
              <div className="sketch-dashed bg-[#FFFDF9] dark:bg-[#1E1B18] p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-typewriter font-semibold text-[#1C1917] dark:text-stone-100 break-all">
                      {user.resumeSummary.fileName}
                    </p>
                    <p className="text-[#57534E] dark:text-stone-400 tabular-nums mt-0.5">
                      {user.resumeSummary.charCount.toLocaleString()} characters extracted
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDeleteResume}
                    className="p-1.5 text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                    title="Delete resume"
                    aria-label="Delete resume"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {user.resumeSummary.highlights.skills.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-stone-300 dark:border-stone-700">
                    <p className="font-typewriter font-medium text-[#292524] dark:text-stone-300">
                      Detected skills
                    </p>
                    <p className="mt-1 text-[#57534E] dark:text-stone-400 leading-relaxed">
                      {user.resumeSummary.highlights.skills.join(' · ')}
                    </p>
                  </div>
                )}

                {user.resumeSummary.highlights.projects.length > 0 && (
                  <div className="pt-2 border-t border-dashed border-stone-300 dark:border-stone-700">
                    <p className="font-typewriter font-medium text-[#292524] dark:text-stone-300">
                      Project lines
                    </p>
                    <ul className="mt-1 space-y-1 text-[#57534E] dark:text-stone-400">
                      {user.resumeSummary.highlights.projects.map((p, i) => (
                        <li key={i} className="truncate">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleUploadResume} className="space-y-4">
              <div>
                <label
                  htmlFor="resume-upload"
                  className="block font-typewriter text-xs font-medium text-[#292524] dark:text-stone-200 mb-1.5"
                >
                  {user?.hasResume ? 'Replace PDF resume' : 'Select PDF resume'}
                </label>
                <input
                  id="resume-upload"
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-[#44403C] dark:text-stone-300 file:mr-3 file:rounded-[6px_3px_5px_3px] file:border-[1.5px] file:border-[#292524] dark:file:border-stone-500 file:bg-[#FFFDF9] dark:file:bg-stone-800 file:px-3 file:py-2 file:font-typewriter file:text-xs file:text-[#1C1917] dark:file:text-stone-200 hover:file:bg-[#F0ECE2]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#44403C] dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded border-[#44403C] text-[#C2410C] focus:ring-[#C2410C]"
                />
                <span>
                  I consent to storing the extracted text from my PDF resume to generate tailored
                  interview questions. I can delete it at any time.
                </span>
              </label>

              <Button type="submit" variant="outline" disabled={uploading} className="w-full">
                <Upload className="h-4 w-4" />
                <span>{uploading ? 'Parsing PDF...' : 'Upload & parse PDF'}</span>
              </Button>
            </form>
          </SketchCard>
        </div>
      </div>
    </WorkspaceLayout>
  );
}
