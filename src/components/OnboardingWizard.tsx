import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Plus, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { ExperienceLevel, TargetRegion, WorkMode } from '../types';

const EXPERIENCE_LEVELS: ExperienceLevel[] = [
  'Student / Intern',
  'Fresher (0-1 yrs)',
  'Entry-Level (1-3 yrs)',
  'Mid-Level (3-6 yrs)',
  'Senior (6+ yrs)',
  'Career Switcher',
];

const WORK_MODES: WorkMode[] = ['Any', 'Remote', 'Hybrid', 'Onsite'];
const REGIONS: TargetRegion[] = ['India', 'International', 'Both'];
const EMPLOYMENT_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract'];

const PRESET_SKILLS = [
  'React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'SQL',
  'Java', 'C++', 'AWS', 'Docker', 'Tailwind CSS', 'Figma', 'Product Strategy', 'Data Analysis',
];

const PRESET_ROLES = [
  'Software Engineer', 'Frontend Developer', 'Full Stack Developer',
  'Backend Engineer', 'AI / ML Intern', 'Data Analyst', 'Product Designer', 'Associate PM',
];

export function OnboardingWizard() {
  const { user, profile, updateProfileState, logout } = useAuth();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState(profile?.fullName || user?.displayName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [education, setEducation] = useState(profile?.education || '');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [graduationYear, setGraduationYear] = useState(profile?.graduationYear || '');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    profile?.experienceLevel || 'Fresher (0-1 yrs)'
  );

  const [preferredRoles, setPreferredRoles] = useState<string[]>(profile?.preferredRoles || []);
  const [roleInput, setRoleInput] = useState('');
  const [skills, setSkills] = useState<string[]>(profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [preferredIndustries, setPreferredIndustries] = useState<string[]>(
    profile?.preferredIndustries || ['Technology & SaaS']
  );
  const [industryInput, setIndustryInput] = useState('');

  const [targetRegion, setTargetRegion] = useState<TargetRegion>(profile?.targetRegion || 'India');
  const [workMode, setWorkMode] = useState<WorkMode>(profile?.workMode || 'Any');
  const [preferredEmploymentTypes, setPreferredEmploymentTypes] = useState<string[]>(
    profile?.preferredEmploymentTypes || ['Full-time', 'Internship']
  );
  const [preferredLocations, setPreferredLocations] = useState<string[]>(
    profile?.preferredLocations || ['Bengaluru', 'Remote']
  );
  const [locationInput, setLocationInput] = useState('');
  const [expectedSalary, setExpectedSalary] = useState(profile?.expectedSalary || '');
  const [careerInterests, setCareerInterests] = useState(profile?.careerInterests || '');

  const addItem = (
    value: string,
    list: string[],
    setter: (next: string[]) => void,
    clearInput: () => void,
    max: number
  ) => {
    const clean = value.trim();
    if (!clean || list.includes(clean) || list.length >= max) return;
    setter([...list, clean]);
    clearInput();
  };

  const toggleEmploymentType = (t: string) => {
    setPreferredEmploymentTypes((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
    );
  };

  const handleFinish = async (skipOptional = false) => {
    if (!fullName.trim()) {
      setError('Full name is required.');
      setStep(1);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await updateProfileState(
        {
          fullName: fullName.trim(),
          email: user?.email || 'user@example.com',
          headline: headline.trim() || undefined,
          education: education.trim() || undefined,
          institution: institution.trim() || undefined,
          graduationYear: graduationYear.trim() || undefined,
          experienceLevel,
          preferredRoles: preferredRoles.length > 0 ? preferredRoles : ['Software Engineer'],
          preferredIndustries,
          skills,
          preferredEmploymentTypes:
            preferredEmploymentTypes.length > 0 ? preferredEmploymentTypes : ['Full-time'],
          preferredLocations,
          workMode,
          targetRegion,
          expectedSalary: skipOptional ? undefined : expectedSalary.trim() || undefined,
          careerInterests: skipOptional ? undefined : careerInterests.trim() || undefined,
          onboardingCompleted: true,
        },
        'Completed career onboarding profile'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] py-10 px-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <p className="font-display text-sm font-semibold text-[#1E40AF]">AI Job Hunter</p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
              Set up your career profile
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Personalizes job recommendations, AI resume checks, and interview questions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Sign out
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { id: 1, label: '01. Education & Stage' },
            { id: 2, label: '02. Roles & Skills' },
            { id: 3, label: '03. Market Preferences' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={`text-left px-4 py-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                step === item.id
                  ? 'bg-white border-[#1E40AF] text-[#1E40AF]'
                  : step > item.id
                    ? 'bg-white border-slate-300 text-slate-900'
                    : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          {error && (
            <div className="mb-5 p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ananya Sharma"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Experience Level *
                  </label>
                  <select
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#1E40AF]"
                  >
                    {EXPERIENCE_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Professional Headline (Optional)
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g., Final-Year B.Tech CS Student · Full-Stack & AI Applications"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Highest Qualification
                  </label>
                  <input
                    type="text"
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder="e.g., B.Tech Computer Science"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    College / Institution
                  </label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="e.g., NIT Surathkal / Pune University"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Graduation Year
                  </label>
                  <input
                    type="text"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    placeholder="e.g., 2027"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              {/* Preferred Roles */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Preferred Job Roles
                </label>
                <div className="flex gap-2 mb-2.5">
                  <input
                    type="text"
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addItem(roleInput, preferredRoles, setPreferredRoles, () => setRoleInput(''), 15);
                      }
                    }}
                    placeholder="Add a role (e.g., Backend Engineer)"
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addItem(roleInput, preferredRoles, setPreferredRoles, () => setRoleInput(''), 15)
                    }
                    className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PRESET_ROLES.filter((r) => !preferredRoles.includes(r)).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        addItem(preset, preferredRoles, setPreferredRoles, () => {}, 15)
                      }
                      className="px-2.5 py-1 text-xs border border-slate-200 text-slate-600 hover:border-slate-400 rounded-md cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                {preferredRoles.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {preferredRoles.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setPreferredRoles(preferredRoles.filter((x) => x !== r))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-blue-50 text-[#1E40AF] border border-blue-200 rounded-md cursor-pointer"
                      >
                        {r}
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Skills */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Skills &amp; Technologies
                </label>
                <div className="flex gap-2 mb-2.5">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addItem(skillInput, skills, setSkills, () => setSkillInput(''), 60);
                      }
                    }}
                    placeholder="Add skill (e.g., React, Python, SQL)"
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                  <button
                    type="button"
                    onClick={() => addItem(skillInput, skills, setSkills, () => setSkillInput(''), 60)}
                    className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PRESET_SKILLS.filter((s) => !skills.includes(s)).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => addItem(preset, skills, setSkills, () => {}, 60)}
                      className="px-2.5 py-1 text-xs border border-slate-200 text-slate-600 hover:border-slate-400 rounded-md cursor-pointer"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {skills.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSkills(skills.filter((x) => x !== s))}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-800 border border-slate-300 rounded-md cursor-pointer"
                      >
                        {s}
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Industries */}
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Preferred Industries (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={industryInput}
                    onChange={(e) => setIndustryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addItem(
                          industryInput,
                          preferredIndustries,
                          setPreferredIndustries,
                          () => setIndustryInput(''),
                          15
                        );
                      }
                    }}
                    placeholder="e.g., FinTech, Cloud SaaS, AI"
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addItem(
                        industryInput,
                        preferredIndustries,
                        setPreferredIndustries,
                        () => setIndustryInput(''),
                        15
                      )
                    }
                    className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                {preferredIndustries.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {preferredIndustries.map((ind) => (
                      <button
                        key={ind}
                        type="button"
                        onClick={() =>
                          setPreferredIndustries(preferredIndustries.filter((x) => x !== ind))
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-800 border border-slate-300 rounded-md cursor-pointer"
                      >
                        {ind}
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Target Market Region
                  </label>
                  <select
                    value={targetRegion}
                    onChange={(e) => setTargetRegion(e.target.value as TargetRegion)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#1E40AF]"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r === 'India' ? 'India (Default)' : r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Work Mode Preference
                  </label>
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#1E40AF]"
                  >
                    {WORK_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  Preferred Employment Types
                </label>
                <div className="flex flex-wrap gap-2">
                  {EMPLOYMENT_TYPES.map((type) => {
                    const active = preferredEmploymentTypes.includes(type);
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => toggleEmploymentType(type)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Preferred Work Locations
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addItem(
                          locationInput,
                          preferredLocations,
                          setPreferredLocations,
                          () => setLocationInput(''),
                          15
                        );
                      }
                    }}
                    placeholder="e.g., Bengaluru, Hyderabad, Pune, London"
                    className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      addItem(
                        locationInput,
                        preferredLocations,
                        setPreferredLocations,
                        () => setLocationInput(''),
                        15
                      )
                    }
                    className="px-3.5 py-2 text-xs font-medium bg-slate-900 text-white rounded-lg cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {preferredLocations.map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() =>
                        setPreferredLocations(preferredLocations.filter((x) => x !== loc))
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-800 border border-slate-300 rounded-md cursor-pointer"
                    >
                      {loc}
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Expected Salary / Stipend (Optional)
                  </label>
                  <input
                    type="text"
                    value={expectedSalary}
                    onChange={(e) => setExpectedSalary(e.target.value)}
                    placeholder="e.g., ₹10 LPA or ₹35,000/mo"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Career Interests (Optional)
                  </label>
                  <input
                    type="text"
                    value={careerInterests}
                    onChange={(e) => setCareerInterests(e.target.value)}
                    placeholder="e.g., AI engineering, developer tools, fintech"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Wizard Footer Controls */}
          <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleFinish(true)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Skip optional questions &amp; enter workspace
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors cursor-pointer"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleFinish(false)}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-4 h-4" />
                  {saving ? 'Saving Profile...' : 'Complete Setup'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
