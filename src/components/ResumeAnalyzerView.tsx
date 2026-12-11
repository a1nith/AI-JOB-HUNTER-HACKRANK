import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { postApi } from '../lib/apiClient';
import {
  listResumeAnalyses,
  logActivity,
  saveResumeAnalysis,
} from '../lib/firestoreService';
import type { ResumeAnalysisResult } from '../types';

interface ResumeAnalyzerViewProps {
  onImportToBuilder: (extracted: ResumeAnalysisResult['extractedProfile'], rawText?: string) => void;
}

export function ResumeAnalyzerView({ onImportToBuilder }: ResumeAnalyzerViewProps) {
  const { user } = useAuth();
  const [fileName, setFileName] = useState<string>('');
  const [mimeType, setMimeType] = useState<string>('');
  const [base64Data, setBase64Data] = useState<string>('');
  const [resumeText, setResumeText] = useState('');
  const [targetJobTitle, setTargetJobTitle] = useState('');
  const [targetJobDescription, setTargetJobDescription] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ResumeAnalysisResult | null>(null);
  const [extractedRawText, setExtractedRawText] = useState<string>('');
  const [history, setHistory] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    if (!user) return;
    void listResumeAnalyses(user.uid).then(setHistory).catch(() => {});
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError('File size must be 8 MB or smaller.');
      return;
    }
    setError(null);
    setFileName(file.name);
    setMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      setBase64Data(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!base64Data && resumeText.trim().length < 40) {
      setError('Please upload a PDF/DOCX/TXT resume or paste at least 40 characters of resume text.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const response = await postApi<{ analysis: ResumeAnalysisResult; rawText: string }>(
        '/api/ai/analyze-resume',
        {
          fileName: fileName || 'Pasted Resume',
          mimeType,
          base64Data: base64Data || undefined,
          resumeText: resumeText.trim() || undefined,
          targetJobTitle: targetJobTitle.trim() || undefined,
          targetJobDescription: targetJobDescription.trim() || undefined,
        }
      );
      setResult(response.analysis);
      setExtractedRawText(response.rawText || '');

      if (user) {
        await saveResumeAnalysis(
          user.uid,
          fileName || 'Pasted Resume',
          response.analysis,
          targetJobTitle.trim() || undefined
        );
        await logActivity(user.uid, {
          type: 'resume',
          title: `Analyzed resume (${fileName || 'Pasted Resume'})`,
          description: `Indicative score: ${response.analysis.overallScore}/100`,
        });
        const updatedHistory = await listResumeAnalyses(user.uid);
        setHistory(updatedHistory);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resume analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">AI Resume Analyzer</h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload a PDF or DOCX resume for an 8-category evaluation, bullet-point rewrites, and optional job-description matching.
        </p>
      </div>

      {/* Upload & Target Job Form */}
      <form
        onSubmit={handleAnalyze}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <label className="block text-xs font-medium text-slate-700">
              Upload Resume (PDF, DOCX, or TXT · Max 8 MB)
            </label>
            <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-xl p-6 bg-[#F8F9FB] hover:border-[#1E40AF] transition-colors cursor-pointer text-center">
              <Upload className="w-6 h-6 text-slate-500 mb-2" />
              <span className="text-sm font-medium text-slate-900">
                {fileName ? fileName : 'Choose PDF or DOCX file'}
              </span>
              <span className="text-xs text-slate-500 mt-1">
                Extracts contact info, skills, projects, experience, and certifications
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {fileName && (
              <button
                type="button"
                onClick={() => {
                  setFileName('');
                  setMimeType('');
                  setBase64Data('');
                }}
                className="text-xs text-red-600 hover:underline cursor-pointer"
              >
                Clear selected file
              </button>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Or Paste Resume Text Directly
              </label>
              <textarea
                rows={5}
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume text here if you prefer not to upload a file..."
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Job Title (Optional — for Job-Specific Analysis)
              </label>
              <input
                type="text"
                value={targetJobTitle}
                onChange={(e) => setTargetJobTitle(e.target.value)}
                placeholder="e.g., Associate Full Stack Developer"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Target Job Description (Optional)
              </label>
              <textarea
                rows={9}
                value={targetJobDescription}
                onChange={(e) => setTargetJobDescription(e.target.value)}
                placeholder="Paste a specific job description to compare keywords, missing competencies, and job-specific compatibility..."
                className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <p className="text-xs text-slate-500">
            Scores are indicative content evaluations—never guarantees of ATS filtering or interviews.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FileCheck2 className="w-4 h-4" />
            )}
            {loading ? 'Analyzing Resume...' : 'Analyze Resume'}
          </button>
        </div>
      </form>

      {/* Analysis Report */}
      {result && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-[#1E40AF]">Indicative Resume Score</p>
                <h2 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
                  {result.extractedProfile?.fullName || fileName || 'Resume Evaluation'}
                </h2>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">{result.summaryVerdict}</p>
              </div>
              <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                <div className="text-right">
                  <span className="font-mono text-4xl font-bold text-[#1E40AF] tabular-nums">
                    {result.overallScore}
                  </span>
                  <span className="font-mono text-sm text-slate-400">/100</span>
                </div>
                <button
                  type="button"
                  onClick={() => onImportToBuilder(result.extractedProfile, extractedRawText)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Import to Resume Builder
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 8 Category Breakdown */}
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                8-Point Structural &amp; Content Breakdown
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.categories.map((cat) => (
                  <div
                    key={cat.name}
                    className="border border-slate-200 rounded-lg p-4 bg-[#F8F9FB] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{cat.name}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-800">
                        {cat.score}/100 ·{' '}
                        <span
                          className={
                            cat.status === 'Strong'
                              ? 'text-emerald-700'
                              : cat.status === 'Needs Polish'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }
                        >
                          {cat.status}
                        </span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{cat.feedback}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Job-Specific Analysis */}
          {result.jobSpecificAnalysis && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-medium text-[#1E40AF]">Job-Specific Comparison</p>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {targetJobTitle || 'Target Role Compatibility'}
                  </h3>
                </div>
                <span className="font-mono text-2xl font-bold text-[#1E40AF] tabular-nums">
                  {result.jobSpecificAnalysis.compatibilityScore}%
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                    Matching Keywords
                  </h4>
                  <p className="text-slate-700">
                    {result.jobSpecificAnalysis.matchingKeywords.join(' · ') || 'None detected'}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-amber-800 mb-2">
                    Missing Keywords
                  </h4>
                  <p className="text-amber-900">
                    {result.jobSpecificAnalysis.missingKeywords.join(' · ') || 'None'}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                    Relevant Strengths
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {result.jobSpecificAnalysis.strengths.map((s) => (
                      <li key={s}>· {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                    Areas to Improve
                  </h4>
                  <ul className="space-y-1 text-xs text-slate-700">
                    {result.jobSpecificAnalysis.improvements.map((s) => (
                      <li key={s}>· {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Weak Statements & Rewrites */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900 mb-1">
                Action-Oriented Bullet Rewrites
              </h3>
              <p className="text-xs text-slate-500">
                Replacing vague phrasing with concrete action verbs and measurable context
              </p>
            </div>

            {result.weakStatements.length === 0 ? (
              <p className="text-xs text-slate-500">No weak bullet statements flagged.</p>
            ) : (
              <div className="space-y-4">
                {result.weakStatements.map((item, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-lg p-4 space-y-2">
                    <p className="text-xs text-red-700 line-through">{item.original}</p>
                    <p className="text-sm font-medium text-emerald-900 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item.improved}</span>
                    </p>
                    <p className="text-xs text-slate-500">Why: {item.reason}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-200">
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                  Missing Information
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {result.missingInfo.map((m) => (
                    <li key={m}>· {m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                  Suggested Keywords
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {result.missingKeywords.join(' · ') || 'No major keyword gaps'}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                  Project Description Tips
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-600">
                  {result.projectRecommendations.map((p) => (
                    <li key={p}>· {p}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Past Saved Analyses */}
      {history.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
            Saved Resume Audits
          </h3>
          <div className="divide-y divide-slate-100">
            {history.map((item) => (
              <div key={String(item.id)} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-medium text-slate-900">{String(item.fileName)}</p>
                  {Boolean(item.targetJobTitle) && (
                    <p className="text-slate-500">Target: {String(item.targetJobTitle)}</p>
                  )}
                </div>
                <span className="font-mono font-semibold text-[#1E40AF] tabular-nums">
                  {String(item.overallScore)}/100
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
