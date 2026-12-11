import React, { useEffect, useState } from 'react';
import { Copy, Download, PenTool, RefreshCw, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { postApi } from '../lib/apiClient';
import {
  deleteCoverLetter,
  listCoverLetters,
  listResumes,
  logActivity,
  saveCoverLetter,
} from '../lib/firestoreService';
import type { CoverLetterRecord, CoverLetterTone, JobListing } from '../types';

interface CoverLetterGeneratorViewProps {
  prefillJob?: JobListing | null;
}

const TONES: CoverLetterTone[] = ['Modern', 'Formal', 'Concise', 'Enthusiastic'];

export function CoverLetterGeneratorView({ prefillJob }: CoverLetterGeneratorViewProps) {
  const { user, profile } = useAuth();
  const [jobTitle, setJobTitle] = useState(prefillJob?.title || '');
  const [company, setCompany] = useState(prefillJob?.company || '');
  const [jobDescription, setJobDescription] = useState(prefillJob?.description || '');
  const [tone, setTone] = useState<CoverLetterTone>('Modern');
  const [content, setContent] = useState('');
  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [savedLetters, setSavedLetters] = useState<CoverLetterRecord[]>([]);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (prefillJob) {
      setJobTitle(prefillJob.title);
      setCompany(prefillJob.company);
      setJobDescription(prefillJob.description);
    }
  }, [prefillJob]);

  useEffect(() => {
    if (!user) return;
    void listCoverLetters(user.uid).then(setSavedLetters).catch(() => {});
  }, [user]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !company.trim()) {
      setError('Please enter both a Job Title and Company Name.');
      return;
    }
    setError(null);
    setNotice(null);
    setGenerating(true);
    try {
      let resumeSummary = '';
      if (user) {
        const resumes = await listResumes(user.uid);
        if (resumes[0]) {
          resumeSummary = `${resumes[0].summary || ''}\nSkills: ${(resumes[0].skills || []).join(', ')}`;
        }
      }
      const res = await postApi<{ content: string }>('/api/ai/cover-letter', {
        profile: profile || {},
        resumeSummary,
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        jobDescription: jobDescription.trim() || undefined,
        tone,
      });
      setContent(res.content);
      setActiveId(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cover letter generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!user || !content.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const id = await saveCoverLetter(
        user.uid,
        {
          jobTitle: jobTitle.trim() || 'Role',
          company: company.trim() || 'Company',
          tone,
          content: content.trim(),
        },
        activeId
      );
      setActiveId(id);
      await logActivity(user.uid, {
        type: 'cover_letter',
        title: `Saved cover letter for ${jobTitle.trim()}`,
        description: `${company.trim()} · ${tone} tone`,
      });
      const updated = await listCoverLetters(user.uid);
      setSavedLetters(updated);
      setNotice('Cover letter saved to your library.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save cover letter.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setNotice('Copied cover letter to clipboard.');
  };

  const handleDownloadTxt = () => {
    if (!content) return;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(company || 'cover_letter').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_cover_letter.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          AI Cover Letter Generator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Generate tailored cover letters anchored in your real skills and projects.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Job Title *</label>
            <input
              type="text"
              required
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g., Software Engineering Intern"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company *</label>
            <input
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g., Kaveri Cloud Systems"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Tone</label>
            <div className="grid grid-cols-2 gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTone(t)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                    tone === t
                      ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Job Description (Optional)
            </label>
            <textarea
              rows={6}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste role responsibilities or requirements to tailor the draft..."
              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg"
            />
          </div>

          {error && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <PenTool className="w-4 h-4" />
            )}
            {generating ? 'Drafting Letter...' : 'Generate Cover Letter'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <span className="text-sm font-semibold text-slate-900">Editable Draft</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!content}
                  onClick={() => void handleCopy()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-40"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  disabled={!content}
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export TXT
                </button>
                <button
                  type="button"
                  disabled={!content || saving}
                  onClick={() => void handleSave()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </div>

            {notice && (
              <div className="p-2.5 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg">
                {notice}
              </div>
            )}

            <textarea
              rows={15}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Your personalized cover letter will appear here. You can edit any sentence before saving or copying."
              className="w-full px-4 py-3 text-sm text-slate-800 leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:border-[#1E40AF]"
            />
          </div>

          {savedLetters.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Saved Cover Letters</h2>
              <div className="divide-y divide-slate-100">
                {savedLetters.map((letter) => (
                  <div
                    key={letter.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveId(letter.id);
                        setJobTitle(letter.jobTitle);
                        setCompany(letter.company);
                        setTone(letter.tone);
                        setContent(letter.content);
                      }}
                      className="text-left hover:text-[#1E40AF] cursor-pointer"
                    >
                      <span className="font-medium text-slate-900">{letter.jobTitle}</span>
                      <span className="text-slate-500"> · {letter.company} · {letter.tone}</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user || !letter.id) return;
                        await deleteCoverLetter(user.uid, letter.id);
                        setSavedLetters((prev) => prev.filter((x) => x.id !== letter.id));
                      }}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
