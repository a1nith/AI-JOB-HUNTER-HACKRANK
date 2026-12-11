import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Download,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { postApi } from '../lib/apiClient';
import {
  deleteResumeDoc,
  listResumes,
  logActivity,
  saveResumeDoc,
} from '../lib/firestoreService';
import type {
  ResumeAnalysisResult,
  ResumeDocument,
  ResumeTemplateStyle,
} from '../types';

interface ResumeBuilderViewProps {
  importedDraft?: {
    extracted: ResumeAnalysisResult['extractedProfile'];
    rawText?: string;
  } | null;
  onClearImport?: () => void;
}

const TEMPLATES: ResumeTemplateStyle[] = ['Modern Clean', 'Executive Classic', 'Technical Minimal'];

export function ResumeBuilderView({ importedDraft, onClearImport }: ResumeBuilderViewProps) {
  const { user, profile } = useAuth();
  const [savedResumes, setSavedResumes] = useState<ResumeDocument[]>([]);
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Resume fields
  const [title, setTitle] = useState('Primary Software Resume');
  const [templateStyle, setTemplateStyle] = useState<ResumeTemplateStyle>('Modern Clean');
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState(profile?.preferredLocations?.[0] || 'Bengaluru, India');
  const [linkedin, setLinkedin] = useState('');
  const [github, setGithub] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [summary, setSummary] = useState('');
  const [skillsText, setSkillsText] = useState((profile?.skills || []).join(', '));
  const [experience, setExperience] = useState<ResumeDocument['experience']>([]);
  const [education, setEducation] = useState<ResumeDocument['education']>(
    profile?.education
      ? [
          {
            degree: profile.education,
            institution: profile.institution || '',
            year: profile.graduationYear || '',
          },
        ]
      : []
  );
  const [projects, setProjects] = useState<ResumeDocument['projects']>([]);
  const [certificationsText, setCertificationsText] = useState('');
  const [achievementsText, setAchievementsText] = useState('');

  // Role optimization state
  const [targetJd, setTargetJd] = useState('');
  const [optTips, setOptTips] = useState<{
    optimizedSummary: string;
    recommendedKeywords: string[];
    sectionTips: string[];
  } | null>(null);

  // Bullet improvement suggestions
  const [bulletOptions, setBulletOptions] = useState<{
    target: { kind: 'exp' | 'proj'; idx: number; bIdx: number };
    suggestions: string[];
  } | null>(null);

  useEffect(() => {
    if (!user) return;
    void listResumes(user.uid).then(setSavedResumes).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!importedDraft) return;
    const ex = importedDraft.extracted;
    setActiveId(undefined);
    setTitle(`${ex.fullName || 'Imported'} Resume`);
    setFullName(ex.fullName || profile?.fullName || '');
    setEmail(ex.email || profile?.email || '');
    setPhone(ex.phone || '');
    setLocation(ex.location || '');
    setLinkedin(ex.linkedin || '');
    setGithub(ex.github || '');
    setPortfolio(ex.portfolio || '');
    setSummary(ex.summary || '');
    setSkillsText((ex.skills || []).join(', '));
    setExperience(ex.experience || []);
    setEducation(ex.education || []);
    setProjects(ex.projects || []);
    setCertificationsText((ex.certifications || []).join('\n'));
    setAchievementsText((ex.achievements || []).join('\n'));
    setNotice('Imported parsed resume data into editor. Review and click Save Resume.');
    onClearImport?.();
  }, [importedDraft, onClearImport, profile]);

  const loadSavedResume = (docItem: ResumeDocument) => {
    setActiveId(docItem.id);
    setTitle(docItem.title);
    setTemplateStyle(docItem.templateStyle);
    setFullName(docItem.fullName);
    setEmail(docItem.email || '');
    setPhone(docItem.phone || '');
    setLocation(docItem.location || '');
    setLinkedin(docItem.linkedin || '');
    setGithub(docItem.github || '');
    setPortfolio(docItem.portfolio || '');
    setSummary(docItem.summary || '');
    setSkillsText((docItem.skills || []).join(', '));
    setExperience(docItem.experience || []);
    setEducation(docItem.education || []);
    setProjects(docItem.projects || []);
    setCertificationsText((docItem.certifications || []).join('\n'));
    setAchievementsText((docItem.achievements || []).join('\n'));
    setNotice(`Loaded "${docItem.title}"`);
  };

  const buildPayload = (): Omit<ResumeDocument, 'id' | 'userId' | 'createdAt' | 'updatedAt'> => ({
    title: title.trim() || 'My Resume',
    templateStyle,
    fullName: fullName.trim() || profile?.fullName || 'Candidate',
    email: email.trim(),
    phone: phone.trim(),
    location: location.trim(),
    linkedin: linkedin.trim(),
    github: github.trim(),
    portfolio: portfolio.trim(),
    summary: summary.trim(),
    skills: skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    experience,
    education,
    projects,
    certifications: certificationsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    achievements: achievementsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  });

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const payload = buildPayload();
      const id = await saveResumeDoc(user.uid, payload, activeId);
      setActiveId(id);
      await logActivity(user.uid, {
        type: 'resume',
        title: `Saved resume "${payload.title}"`,
        description: payload.templateStyle,
      });
      const refreshed = await listResumes(user.uid);
      setSavedResumes(refreshed);
      setNotice('Resume saved to your cloud workspace.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save resume.');
    } finally {
      setSaving(false);
    }
  };

  const handleDraftSummary = async () => {
    setAiBusy(true);
    setError(null);
    try {
      const res = await postApi<{ summary: string }>('/api/ai/resume-assist', {
        action: 'generate_summary',
        targetRole: profile?.preferredRoles?.[0] || title,
        skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        experienceLevel: profile?.experienceLevel,
        currentResume: buildPayload(),
      });
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI summary drafting failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleImproveBullet = async (
    kind: 'exp' | 'proj',
    idx: number,
    bIdx: number,
    text: string
  ) => {
    if (!text.trim()) return;
    setAiBusy(true);
    setError(null);
    try {
      const res = await postApi<{ suggestions: string[] }>('/api/ai/resume-assist', {
        action: 'improve_bullet',
        bulletText: text,
        targetRole: profile?.preferredRoles?.[0] || title,
      });
      setBulletOptions({ target: { kind, idx, bIdx }, suggestions: res.suggestions || [] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bullet improvement failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleOptimizeForRole = async () => {
    if (!targetJd.trim()) return;
    setAiBusy(true);
    setError(null);
    try {
      const res = await postApi<{
        optimizedSummary: string;
        recommendedKeywords: string[];
        sectionTips: string[];
      }>('/api/ai/resume-assist', {
        action: 'optimize_for_role',
        targetRole: profile?.preferredRoles?.[0] || title,
        jobDescription: targetJd,
        currentResume: buildPayload(),
      });
      setOptTips(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Role optimization failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const exportPdf = () => {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const margin = 44;
    const maxW = 507;
    let y = 50;

    const checkPage = (needed = 24) => {
      if (y + needed > 790) {
        doc.addPage();
        y = 50;
      }
    };

    const writeWrapped = (text: string, fontSize: number, bold = false, gap = 14) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(text, maxW) as string[];
      for (const line of lines) {
        checkPage(gap);
        doc.text(line, margin, y);
        y += gap;
      }
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(fullName || 'Candidate Name', margin, y);
    y += 20;

    const contactLine = [email, phone, location, linkedin, github].filter(Boolean).join('  |  ');
    if (contactLine) {
      doc.setTextColor(71, 85, 105);
      writeWrapped(contactLine, 9.5, false, 13);
      doc.setTextColor(15, 23, 42);
    }
    y += 6;

    const sectionHeader = (heading: string) => {
      checkPage(28);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(heading.toUpperCase(), margin, y);
      y += 4;
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, y, margin + maxW, y);
      y += 14;
    };

    if (summary.trim()) {
      sectionHeader('Professional Summary');
      writeWrapped(summary.trim(), 10, false, 14);
      y += 6;
    }

    const skillList = skillsText.split(',').map((s) => s.trim()).filter(Boolean);
    if (skillList.length > 0) {
      sectionHeader('Skills');
      writeWrapped(skillList.join(' · '), 10, false, 14);
      y += 6;
    }

    if (experience.length > 0) {
      sectionHeader('Experience');
      for (const exp of experience) {
        writeWrapped(`${exp.role} — ${exp.company} (${exp.startDate} – ${exp.endDate})`, 10.5, true, 14);
        for (const b of exp.bullets.filter(Boolean)) {
          writeWrapped(`• ${b}`, 9.8, false, 13);
        }
        y += 4;
      }
    }

    if (projects.length > 0) {
      sectionHeader('Projects');
      for (const proj of projects) {
        writeWrapped(`${proj.name}${proj.techStack ? ` | ${proj.techStack}` : ''}`, 10.5, true, 14);
        for (const b of proj.bullets.filter(Boolean)) {
          writeWrapped(`• ${b}`, 9.8, false, 13);
        }
        y += 4;
      }
    }

    if (education.length > 0) {
      sectionHeader('Education');
      for (const edu of education) {
        writeWrapped(
          `${edu.degree} — ${edu.institution} (${edu.year})${edu.grade ? ` · ${edu.grade}` : ''}`,
          10,
          false,
          14
        );
      }
      y += 4;
    }

    const certs = certificationsText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (certs.length > 0) {
      sectionHeader('Certifications');
      for (const c of certs) {
        writeWrapped(`• ${c}`, 9.8, false, 13);
      }
    }

    const safeFile = (fullName || 'resume').toLowerCase().replace(/[^a-z0-9]+/g, '_');
    doc.save(`${safeFile}_resume.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">AI Resume Builder</h1>
          <p className="text-sm text-slate-600 mt-1">
            Craft, optimize, and export ATS-friendly resumes with live formatting preview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={templateStyle}
            onChange={(e) => setTemplateStyle(e.target.value as ResumeTemplateStyle)}
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white"
          >
            {TEMPLATES.map((t) => (
              <option key={t} value={t}>
                Template: {t}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Resume'}
          </button>

          <button
            type="button"
            onClick={exportPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Saved Resumes Strip */}
      {savedResumes.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-2 no-print">
          <span className="text-xs font-medium text-slate-500 mr-2">Saved Versions:</span>
          {savedResumes.map((r) => (
            <div key={r.id} className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => loadSavedResume(r)}
                className={`px-3 py-1 text-xs rounded-lg border cursor-pointer ${
                  activeId === r.id
                    ? 'bg-blue-50 border-[#1E40AF] text-[#1E40AF] font-medium'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {r.title}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!user || !r.id) return;
                  await deleteResumeDoc(user.uid, r.id);
                  setSavedResumes((prev) => prev.filter((x) => x.id !== r.id));
                  if (activeId === r.id) setActiveId(undefined);
                }}
                className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                title="Delete resume"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {notice && (
        <div className="p-3 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg no-print">
          {notice}
        </div>
      )}
      {error && (
        <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg no-print">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Editor Column */}
        <div className="xl:col-span-6 space-y-5 no-print">
          {/* Contact & Title */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Resume Version Name
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">LinkedIn URL</label>
                <input
                  type="text"
                  value={linkedin}
                  onChange={(e) => setLinkedin(e.target.value)}
                  placeholder="linkedin.com/in/..."
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">GitHub URL</label>
                <input
                  type="text"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  placeholder="github.com/..."
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Portfolio</label>
                <input
                  type="text"
                  value={portfolio}
                  onChange={(e) => setPortfolio(e.target.value)}
                  placeholder="yoursite.dev"
                  className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Summary & Skills */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800">Professional Summary</label>
              <button
                type="button"
                disabled={aiBusy}
                onClick={() => void handleDraftSummary()}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer disabled:opacity-50"
              >
                {aiBusy ? <RefreshCw className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                Draft with AI
              </button>
            </div>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise 2-3 sentence summary highlighting core strengths and target direction..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                Skills (Comma-separated)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React, TypeScript, Node.js, PostgreSQL, AWS"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Experience */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setExperience([
                    ...experience,
                    { role: '', company: '', location: '', startDate: '', endDate: '', bullets: [''] },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Role
              </button>
            </div>

            {experience.map((exp, idx) => (
              <div key={idx} className="p-4 border border-slate-200 rounded-lg bg-[#F8F9FB] space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-slate-500">Role #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => setExperience(experience.filter((_, i) => i !== idx))}
                    className="text-xs text-red-600 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, role: e.target.value };
                      setExperience(next);
                    }}
                    placeholder="Role Title"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, company: e.target.value };
                      setExperience(next);
                    }}
                    placeholder="Company"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={exp.startDate}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, startDate: e.target.value };
                      setExperience(next);
                    }}
                    placeholder="Start (e.g., May 2025)"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={exp.endDate}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, endDate: e.target.value };
                      setExperience(next);
                    }}
                    placeholder="End (e.g., Present)"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="space-y-2">
                  {exp.bullets.map((b, bIdx) => (
                    <div key={bIdx} className="flex gap-2">
                      <input
                        type="text"
                        value={b}
                        onChange={(e) => {
                          const next = [...experience];
                          const bullets = [...exp.bullets];
                          bullets[bIdx] = e.target.value;
                          next[idx] = { ...exp, bullets };
                          setExperience(next);
                        }}
                        placeholder="Impact bullet point..."
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                      <button
                        type="button"
                        disabled={aiBusy}
                        onClick={() => void handleImproveBullet('exp', idx, bIdx, b)}
                        className="px-2.5 py-1 text-xs font-medium text-[#1E40AF] border border-blue-200 bg-blue-50 rounded cursor-pointer whitespace-nowrap"
                      >
                        AI Polish
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...experience];
                      next[idx] = { ...exp, bullets: [...exp.bullets, ''] };
                      setExperience(next);
                    }}
                    className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    + Add bullet
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Projects */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Projects</h3>
              <button
                type="button"
                onClick={() =>
                  setProjects([...projects, { name: '', techStack: '', link: '', bullets: [''] }])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Project
              </button>
            </div>

            {projects.map((proj, idx) => (
              <div key={idx} className="p-4 border border-slate-200 rounded-lg bg-[#F8F9FB] space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-slate-500">Project #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => setProjects(projects.filter((_, i) => i !== idx))}
                    className="text-xs text-red-600 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={proj.name}
                    onChange={(e) => {
                      const next = [...projects];
                      next[idx] = { ...proj, name: e.target.value };
                      setProjects(next);
                    }}
                    placeholder="Project Name"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={proj.techStack}
                    onChange={(e) => {
                      const next = [...projects];
                      next[idx] = { ...proj, techStack: e.target.value };
                      setProjects(next);
                    }}
                    placeholder="Tech Stack (React, Node.js)"
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                  />
                </div>
                <div className="space-y-2">
                  {proj.bullets.map((b, bIdx) => (
                    <div key={bIdx} className="flex gap-2">
                      <input
                        type="text"
                        value={b}
                        onChange={(e) => {
                          const next = [...projects];
                          const bullets = [...proj.bullets];
                          bullets[bIdx] = e.target.value;
                          next[idx] = { ...proj, bullets };
                          setProjects(next);
                        }}
                        placeholder="Project outcome bullet..."
                        className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                      <button
                        type="button"
                        disabled={aiBusy}
                        onClick={() => void handleImproveBullet('proj', idx, bIdx, b)}
                        className="px-2.5 py-1 text-xs font-medium text-[#1E40AF] border border-blue-200 bg-blue-50 rounded cursor-pointer whitespace-nowrap"
                      >
                        AI Polish
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...projects];
                      next[idx] = { ...proj, bullets: [...proj.bullets, ''] };
                      setProjects(next);
                    }}
                    className="text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    + Add bullet
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Bullet Improvement Picker */}
          {bulletOptions && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#1E40AF]">
                  Choose an improved bullet rewrite:
                </p>
                <button
                  type="button"
                  onClick={() => setBulletOptions(null)}
                  className="text-xs text-slate-600 cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="space-y-2">
                {bulletOptions.suggestions.map((sug, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => {
                      const { kind, idx, bIdx } = bulletOptions.target;
                      if (kind === 'exp') {
                        const next = [...experience];
                        const bullets = [...next[idx].bullets];
                        bullets[bIdx] = sug;
                        next[idx] = { ...next[idx], bullets };
                        setExperience(next);
                      } else {
                        const next = [...projects];
                        const bullets = [...next[idx].bullets];
                        bullets[bIdx] = sug;
                        next[idx] = { ...next[idx], bullets };
                        setProjects(next);
                      }
                      setBulletOptions(null);
                    }}
                    className="w-full text-left p-3 text-xs text-slate-900 bg-white border border-blue-200 hover:border-[#1E40AF] rounded-lg cursor-pointer"
                  >
                    {sug}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Education & Certifications */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Education</h3>
              <button
                type="button"
                onClick={() =>
                  setEducation([...education, { degree: '', institution: '', year: '', grade: '' }])
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Education
              </button>
            </div>
            {education.map((edu, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2.5 p-3 border border-slate-200 rounded-lg bg-[#F8F9FB]">
                <input
                  type="text"
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...education];
                    next[idx] = { ...edu, degree: e.target.value };
                    setEducation(next);
                  }}
                  placeholder="Degree (B.Tech CS)"
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <input
                  type="text"
                  value={edu.institution}
                  onChange={(e) => {
                    const next = [...education];
                    next[idx] = { ...edu, institution: e.target.value };
                    setEducation(next);
                  }}
                  placeholder="Institution"
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <input
                  type="text"
                  value={edu.year}
                  onChange={(e) => {
                    const next = [...education];
                    next[idx] = { ...edu, year: e.target.value };
                    setEducation(next);
                  }}
                  placeholder="Year (2026)"
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
                <input
                  type="text"
                  value={edu.grade || ''}
                  onChange={(e) => {
                    const next = [...education];
                    next[idx] = { ...edu, grade: e.target.value };
                    setEducation(next);
                  }}
                  placeholder="CGPA / Grade (optional)"
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                />
              </div>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Certifications (One per line)
                </label>
                <textarea
                  rows={3}
                  value={certificationsText}
                  onChange={(e) => setCertificationsText(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Achievements (One per line)
                </label>
                <textarea
                  rows={3}
                  value={achievementsText}
                  onChange={(e) => setAchievementsText(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Optimize for Target Role */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Optimize Resume for a Target Job Description
            </h3>
            <textarea
              rows={3}
              value={targetJd}
              onChange={(e) => setTargetJd(e.target.value)}
              placeholder="Paste a target job description to get tailored summary and keyword recommendations..."
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
            />
            <button
              type="button"
              disabled={aiBusy || !targetJd.trim()}
              onClick={() => void handleOptimizeForRole()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Get Optimization Suggestions
            </button>

            {optTips && (
              <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-800 mb-1">Suggested Summary:</p>
                  <p className="text-slate-700 bg-slate-50 p-3 rounded border border-slate-200">
                    {optTips.optimizedSummary}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSummary(optTips.optimizedSummary)}
                    className="mt-1.5 text-[#1E40AF] font-medium hover:underline cursor-pointer"
                  >
                    Apply suggested summary
                  </button>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 mb-1">Recommended Keywords:</p>
                  <p className="text-slate-600">{optTips.recommendedKeywords.join(' · ')}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-800 mb-1">Section Recommendations:</p>
                  <ul className="space-y-1 text-slate-600">
                    {optTips.sectionTips.map((t) => (
                      <li key={t}>· {t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Live Resume Sheet Preview */}
        <div className="xl:col-span-6 sticky top-24">
          <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 print-only-resume min-h-[760px]">
            <header
              className={`pb-4 mb-5 border-b ${
                templateStyle === 'Executive Classic'
                  ? 'border-slate-900 text-center'
                  : templateStyle === 'Technical Minimal'
                    ? 'border-slate-300'
                    : 'border-[#1E40AF]'
              }`}
            >
              <h2 className="font-display text-2xl font-bold text-slate-900">
                {fullName || 'Your Name'}
              </h2>
              <p className="text-xs text-slate-600 mt-1.5">
                {[email, phone, location, linkedin, github, portfolio].filter(Boolean).join(' · ')}
              </p>
            </header>

            {summary && (
              <section className="mb-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1.5">
                  Summary
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">{summary}</p>
              </section>
            )}

            {skillsText.trim() && (
              <section className="mb-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1.5">
                  Technical Skills
                </h3>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {skillsText
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </section>
            )}

            {experience.length > 0 && (
              <section className="mb-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
                  Experience
                </h3>
                <div className="space-y-3">
                  {experience.map((exp, i) => (
                    <div key={i}>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          {exp.role || 'Role'} · {exp.company || 'Company'}
                        </span>
                        <span className="font-mono text-slate-500 shrink-0">
                          {exp.startDate} – {exp.endDate}
                        </span>
                      </div>
                      <ul className="mt-1 space-y-1 list-disc pl-4 text-xs text-slate-700">
                        {exp.bullets.filter(Boolean).map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {projects.length > 0 && (
              <section className="mb-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
                  Projects
                </h3>
                <div className="space-y-3">
                  {projects.map((proj, i) => (
                    <div key={i}>
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">{proj.name || 'Project'}</span>
                        <span className="text-slate-500">{proj.techStack}</span>
                      </div>
                      <ul className="mt-1 space-y-1 list-disc pl-4 text-xs text-slate-700">
                        {proj.bullets.filter(Boolean).map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {education.length > 0 && (
              <section className="mb-5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-2">
                  Education
                </h3>
                <div className="space-y-1.5">
                  {education.map((edu, i) => (
                    <div key={i} className="flex items-baseline justify-between text-xs">
                      <span className="text-slate-800">
                        <strong className="font-semibold">{edu.degree}</strong> — {edu.institution}
                        {edu.grade ? ` · ${edu.grade}` : ''}
                      </span>
                      <span className="font-mono text-slate-500">{edu.year}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {certificationsText.trim() && (
              <section className="mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1.5">
                  Certifications
                </h3>
                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {certificationsText
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                </ul>
              </section>
            )}

            {achievementsText.trim() && (
              <section>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1.5">
                  Achievements
                </h3>
                <ul className="list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {achievementsText
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
