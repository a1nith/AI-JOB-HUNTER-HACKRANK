import React, { useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ExternalLink,
  PenTool,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { postApi } from '../lib/apiClient';
import {
  createApplication,
  listResumes,
  logActivity,
  removeSavedJob,
  saveJobBookmark,
} from '../lib/firestoreService';
import type { JobListing, JobMatchResult } from '../types';

interface JobDetailsViewProps {
  job: JobListing;
  onBack: () => void;
  onDraftCoverLetter: (job: JobListing) => void;
  onCheckSkillGap: (job: JobListing) => void;
}

export function JobDetailsView({
  job,
  onBack,
  onDraftCoverLetter,
  onCheckSkillGap,
}: JobDetailsViewProps) {
  const { user, profile, savedJobs, applications } = useAuth();
  const [matchResult, setMatchResult] = useState<JobMatchResult | null>(null);
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const savedRecord = savedJobs.find((s) => s.jobId === job.id);
  const trackedRecord = applications.find((a) => a.jobId === job.id);

  const runAiMatch = async () => {
    if (!user || !profile) return;
    setMatchLoading(true);
    setMatchError(null);
    try {
      const resumes = await listResumes(user.uid);
      const latestResume = resumes[0];
      const resumeSummaryText = latestResume
        ? `${latestResume.summary || ''}\nSkills: ${(latestResume.skills || []).join(', ')}\n${latestResume.rawText || ''}`
        : undefined;

      const result = await postApi<JobMatchResult>('/api/ai/job-match', {
        profile,
        resumeText: resumeSummaryText,
        job,
      });
      setMatchResult(result);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'AI match evaluation failed.');
    } finally {
      setMatchLoading(false);
    }
  };

  const handleToggleSave = async () => {
    if (!user) return;
    if (savedRecord?.id) {
      await removeSavedJob(user.uid, savedRecord.id);
      setStatusNotice('Removed from saved jobs.');
    } else {
      await saveJobBookmark(user.uid, {
        jobId: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        employmentType: job.employmentType,
        workMode: job.workMode,
        salary: job.salary,
        sourceName: job.sourceName,
        sourceType: job.sourceType,
        applyUrl: job.applyUrl,
        skills: job.skills,
        matchScore: matchResult?.matchPercentage,
      });
      await logActivity(user.uid, {
        type: 'saved_job',
        title: `Saved ${job.title}`,
        description: job.company,
      });
      setStatusNotice('Saved to your bookmarks.');
    }
  };

  const handleTrack = async (status: 'saved' | 'applied') => {
    if (!user || trackedRecord) return;
    await createApplication(user.uid, {
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      location: job.location,
      employmentType: job.employmentType,
      workMode: job.workMode,
      salary: job.salary,
      sourceUrl: job.applyUrl,
      sourceName: job.sourceName,
      status,
      appliedDate: status === 'applied' ? new Date().toISOString().slice(0, 10) : undefined,
      deadline: job.deadline,
      matchScore: matchResult?.matchPercentage,
    });
    await logActivity(user.uid, {
      type: 'application',
      title: `${status === 'applied' ? 'Marked applied' : 'Tracked'} ${job.title}`,
      description: job.company,
    });
    setStatusNotice(
      status === 'applied'
        ? 'Logged as Applied in your Application Tracker.'
        : 'Added to your Application Tracker.'
    );
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Job Discovery
      </button>

      {/* Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
              <span className="font-medium text-slate-800">{job.company}</span>
              <span aria-hidden="true">·</span>
              <span>
                {job.sourceType === 'live_api'
                  ? `Live API (${job.sourceName})`
                  : `Demonstration Catalog (${job.sourceName})`}
              </span>
              <span aria-hidden="true">·</span>
              <span>Posted {job.postedDate}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {job.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 mt-2">
              <span>{job.location}</span>
              <span aria-hidden="true">·</span>
              <span>{job.employmentType}</span>
              <span aria-hidden="true">·</span>
              <span>{job.workMode}</span>
              <span aria-hidden="true">·</span>
              <span>{job.experienceLevel}</span>
            </div>
            {job.salary && (
              <p className="text-sm font-mono text-slate-800 mt-2 tabular-nums">
                Compensation: {job.salary}{' '}
                {!job.salaryVerified && (
                  <span className="font-sans text-xs text-slate-500">(Demonstration estimate)</span>
                )}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleToggleSave()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                savedRecord
                  ? 'bg-blue-50 text-[#1E40AF] border-blue-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {savedRecord ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              {savedRecord ? 'Saved' : 'Save'}
            </button>

            <button
              type="button"
              disabled={Boolean(trackedRecord)}
              onClick={() => void handleTrack('applied')}
              className={`px-4 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                trackedRecord
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 cursor-default'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {trackedRecord ? `In Tracker (${trackedRecord.status})` : 'Log as Applied'}
            </button>

            {job.sourceType === 'live_api' ? (
              <a
                href={job.applyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg"
              >
                Apply on {job.sourceName.replace(' Live API', '')}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            ) : (
              <span className="px-3.5 py-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
                Sample Listing (Not a live employer link)
              </span>
            )}
          </div>
        </div>

        {statusNotice && (
          <div className="mt-4 p-3 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg">
            {statusNotice}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-slate-200 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={matchLoading}
            onClick={() => void runAiMatch()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer disabled:opacity-60"
          >
            {matchLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {matchResult ? 'Re-run AI Match Evaluation' : 'Run AI Compatibility Check'}
          </button>

          <button
            type="button"
            onClick={() => onDraftCoverLetter(job)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <PenTool className="w-3.5 h-3.5" />
            Generate Tailored Cover Letter
          </button>

          <button
            type="button"
            onClick={() => onCheckSkillGap(job)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            <Target className="w-3.5 h-3.5" />
            Run Skill Gap Analysis
          </button>
        </div>
      </div>

      {/* AI Compatibility Panel */}
      {matchError && (
        <div className="p-4 text-xs text-red-800 bg-red-50 border border-red-200 rounded-xl">
          {matchError}
        </div>
      )}

      {matchResult && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-medium text-[#1E40AF]">AI Compatibility Report</p>
              <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                Profile &amp; Resume Alignment
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Note: This is an estimated AI alignment score against the role text, not an employer selection probability.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="font-mono text-3xl font-bold text-[#1E40AF] tabular-nums">
                {matchResult.matchPercentage}%
              </p>
              <p className="text-xs text-slate-500">Estimated Match</p>
            </div>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{matchResult.verdictSummary}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-2">
                Matching Skills
              </h3>
              {matchResult.matchingSkills.length === 0 ? (
                <p className="text-xs text-slate-500">No direct overlaps detected.</p>
              ) : (
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {matchResult.matchingSkills.map((s) => (
                    <li key={s} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-2">
                Missing / Gap Skills
              </h3>
              {matchResult.missingSkills.length === 0 ? (
                <p className="text-xs text-slate-500">No major missing skills identified.</p>
              ) : (
                <ul className="space-y-1.5 text-sm text-amber-800">
                  {matchResult.missingSkills.map((s) => (
                    <li key={s}>· {s}</li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-2">
                Your Strengths for This Role
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {matchResult.strengths.map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-2">
                Application Recommendations
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {matchResult.applicationRecommendations.map((rec) => (
                  <li key={rec}>· {rec}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Role Description & Requirements */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 mb-2">
            Role Overview
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {job.description}
          </p>
        </div>

        {job.skills.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">Key Skills &amp; Stack</h3>
            <p className="text-sm text-slate-600">{job.skills.join(' · ')}</p>
          </div>
        )}

        {job.requirements.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">Requirements</h3>
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
              {job.requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}

        {job.responsibilities.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-2">Responsibilities</h3>
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
              {job.responsibilities.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
