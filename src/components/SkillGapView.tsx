import React, { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Target } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { postApi } from '../lib/apiClient';
import type { JobListing, SkillGapResult } from '../types';

interface SkillGapViewProps {
  prefillJob?: JobListing | null;
}

export function SkillGapView({ prefillJob }: SkillGapViewProps) {
  const { profile } = useAuth();
  const [targetRole, setTargetRole] = useState(
    prefillJob?.title || profile?.preferredRoles?.[0] || 'Full Stack Developer'
  );
  const [jobDescription, setJobDescription] = useState(prefillJob?.description || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SkillGapResult | null>(null);

  useEffect(() => {
    if (prefillJob) {
      setTargetRole(prefillJob.title);
      setJobDescription(prefillJob.description);
    }
  }, [prefillJob]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRole.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await postApi<SkillGapResult>('/api/ai/skill-gap', {
        profile: profile || {},
        targetRole: targetRole.trim(),
        jobDescription: jobDescription.trim() || undefined,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Skill gap analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Skill Gap Analyzer</h1>
        <p className="text-sm text-slate-600 mt-1">
          Compare your current skills ({profile?.skills?.length || 0} listed) against a target role
          to build a structured upskilling roadmap.
        </p>
      </div>

      <form
        onSubmit={handleAnalyze}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Role *</label>
            <input
              type="text"
              required
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g., Applied AI Engineer / Cloud DevOps"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Your Current Skills
            </label>
            <p className="text-xs text-slate-600 px-3 py-2 bg-[#F8F9FB] border border-slate-200 rounded-lg truncate">
              {profile?.skills?.length ? profile.skills.join(', ') : 'No skills added in profile yet'}
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Optional Job Description (For precise role comparison)
          </label>
          <textarea
            rows={4}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste a target job description or leave blank for general market expectations..."
            className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg"
          />
        </div>

        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Target className="w-4 h-4" />
            )}
            {loading ? 'Analyzing Gaps...' : 'Analyze Skill Gaps'}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#1E40AF]">Indicative Role Readiness</p>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">{targetRole}</h2>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">{result.summary}</p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <span className="font-mono text-4xl font-bold text-[#1E40AF] tabular-nums">
                {result.readinessScore}%
              </span>
              <p className="text-xs text-slate-500">Current Readiness</p>
            </div>
          </div>

          {/* Matched vs Missing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Matched Skills</h3>
              {result.matchedSkills.length === 0 ? (
                <p className="text-xs text-slate-500">No direct overlaps found yet.</p>
              ) : (
                <ul className="space-y-2 text-sm text-slate-700">
                  {result.matchedSkills.map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              )}

              {result.certificationSuggestions.length > 0 && (
                <div className="mt-6 pt-5 border-t border-slate-200">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-2">
                    Recommended Certifications
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-600">
                    {result.certificationSuggestions.map((c) => (
                      <li key={c}>· {c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">
                Priority Missing Skills
              </h3>
              <div className="divide-y divide-slate-200">
                {result.criticalMissingSkills.map((item) => (
                  <div key={item.skill} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-slate-900">{item.skill}</span>
                      <span className="font-mono text-xs text-slate-600 tabular-nums">
                        <span
                          className={
                            item.priority === 'High'
                              ? 'text-red-700 font-semibold'
                              : item.priority === 'Medium'
                                ? 'text-amber-700 font-semibold'
                                : 'text-slate-600'
                          }
                        >
                          {item.priority} Priority
                        </span>{' '}
                        · ~{item.estimatedWeeks} wks
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Learning Roadmap */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <h3 className="font-display text-lg font-semibold text-slate-900 mb-4">
              Structured Learning Roadmap
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {result.learningRoadmap.map((phase) => (
                <div
                  key={phase.phase}
                  className="border border-slate-200 rounded-lg p-5 bg-[#F8F9FB] flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#1E40AF]">
                      {phase.phase} · {phase.duration}
                    </p>
                    <h4 className="font-display text-base font-semibold text-slate-900 mt-1 mb-2">
                      {phase.title}
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                      {phase.actionItems.map((act) => (
                        <li key={act}>{act}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-3 border-t border-slate-200">
                    <p className="text-xs font-semibold text-slate-800">Portfolio Project Idea</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {phase.recommendedProjectIdea}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
