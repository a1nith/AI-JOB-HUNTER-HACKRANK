import React, { useState } from 'react';
import { BookmarkCheck, CheckCircle2, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { removeSavedJob } from '../lib/firestoreService';
import type { ExperienceLevel, TargetRegion, WorkMode } from '../types';

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Student / Intern',
  'Fresher (0-1 yrs)',
  'Entry-Level (1-3 yrs)',
  'Mid-Level (3-6 yrs)',
  'Senior (6+ yrs)',
  'Career Switcher',
];

export function ProfileSettingsView() {
  const { user, profile, savedJobs, updateProfileState, resetPassword } = useAuth();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [education, setEducation] = useState(profile?.education || '');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || '');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    profile?.experienceLevel || 'Fresher (0-1 yrs)'
  );
  const [rolesText, setRolesText] = useState((profile?.preferredRoles || []).join(', '));
  const [skillsText, setSkillsText] = useState((profile?.skills || []).join(', '));
  const [industriesText, setIndustriesText] = useState(
    (profile?.preferredIndustries || []).join(', ')
  );
  const [locationsText, setLocationsText] = useState(
    (profile?.preferredLocations || []).join(', ')
  );
  const [employmentTypesText, setEmploymentTypesText] = useState(
    (profile?.preferredEmploymentTypes || ['Full-time']).join(', ')
  );
  const [workMode, setWorkMode] = useState<WorkMode>(profile?.workMode || 'Any');
  const [targetRegion, setTargetRegion] = useState<TargetRegion>(profile?.targetRegion || 'India');
  const [expectedSalary, setExpectedSalary] = useState(profile?.expectedSalary || '');
  const [careerInterests, setCareerInterests] = useState(profile?.careerInterests || '');

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const parseCsv = (val: string) =>
    val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      await updateProfileState(
        {
          fullName: fullName.trim() || 'Candidate',
          email: profile?.email || user?.email || 'user@example.com',
          headline: headline.trim() || undefined,
          education: education.trim() || undefined,
          institution: institution.trim() || undefined,
          graduationYear: graduationYear.trim() || undefined,
          experienceLevel,
          preferredRoles: parseCsv(rolesText),
          skills: parseCsv(skillsText),
          preferredIndustries: parseCsv(industriesText),
          preferredLocations: parseCsv(locationsText),
          preferredEmploymentTypes: parseCsv(employmentTypesText),
          workMode,
          targetRegion,
          expectedSalary: expectedSalary.trim() || undefined,
          careerInterests: careerInterests.trim() || undefined,
          onboardingCompleted: true,
        },
        'Updated career profile & preferences'
      );
      setNotice('Profile and preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Profile &amp; Settings</h1>
        <p className="text-sm text-slate-600 mt-1">
          Keep your skills, qualifications, and regional preferences up to date for accurate job matching.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              disabled
              value={profile?.email || user?.email || ''}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Professional Headline
            </label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Education / Qualification
            </label>
            <input
              type="text"
              value={education}
              onChange={(e) => setEducation(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              College / Institution
            </label>
            <input
              type="text"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Graduation Year
            </label>
            <input
              type="text"
              value={graduationYear}
              onChange={(e) => setGraduationYear(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Experience Level
            </label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-4 pt-4 border-t border-slate-200">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Skills &amp; Technologies (Comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Roles (Comma-separated)
              </label>
              <input
                type="text"
                value={rolesText}
                onChange={(e) => setRolesText(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Industries (Comma-separated)
              </label>
              <input
                type="text"
                value={industriesText}
                onChange={(e) => setIndustriesText(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Preferred Locations (Comma-separated)
              </label>
              <input
                type="text"
                value={locationsText}
                onChange={(e) => setLocationsText(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Employment Types (Comma-separated)
              </label>
              <input
                type="text"
                value={employmentTypesText}
                onChange={(e) => setEmploymentTypesText(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Market</label>
              <select
                value={targetRegion}
                onChange={(e) => setTargetRegion(e.target.value as TargetRegion)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="India">India (Default)</option>
                <option value="International">International</option>
                <option value="Both">Both India &amp; International</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Any">Any</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Expected Salary Range
              </label>
              <input
                type="text"
                value={expectedSalary}
                onChange={(e) => setExpectedSalary(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Career Interests
              </label>
              <input
                type="text"
                value={careerInterests}
                onChange={(e) => setCareerInterests(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {notice && (
          <div className="p-3 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{notice}</span>
          </div>
        )}
        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          {user?.providerData?.some((p) => p.providerId === 'password') ? (
            <button
              type="button"
              onClick={async () => {
                if (!user?.email) return;
                await resetPassword(user.email);
                setNotice(`Password reset link sent to ${user.email}`);
              }}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
            >
              Send password reset email
            </button>
          ) : (
            <span className="text-xs text-slate-500">Signed in with Google Authentication</span>
          )}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Saved Jobs Library */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="w-4 h-4 text-[#1E40AF]" />
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Saved Opportunities ({savedJobs.length})
            </h2>
          </div>
        </div>
        {savedJobs.length === 0 ? (
          <p className="text-xs text-slate-500">No saved jobs yet. Bookmark listings in Job Discovery.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {savedJobs.map((job) => (
              <div key={job.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">{job.title}</p>
                  <p className="text-slate-500">
                    {job.company} · {job.location || 'Remote'} ·{' '}
                    {job.sourceType === 'live_api' ? job.sourceName : 'Demonstration Data'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => job.id && user && void removeSavedJob(user.uid, job.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  title="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
