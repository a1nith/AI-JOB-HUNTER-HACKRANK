import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  RefreshCw,
  Search,
  Sparkles,
  User,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../contexts/AuthContext';
import { getApi, postApi } from '../lib/apiClient';
import type { JobListing } from '../types';
import type { AppRoute } from './AppShell';

interface DashboardViewProps {
  onNavigate: (route: AppRoute) => void;
  onSearchJobs: (query: string) => void;
  onSelectJob: (job: JobListing) => void;
}

interface CareerInsight {
  title: string;
  detail: string;
  actionLabel: string;
  targetView: string;
}

export function computeLocalOverlapScore(
  job: JobListing,
  userSkills: string[],
  preferredRoles: string[],
  workMode: string,
  targetRegion: string
): number {
  let score = 40;
  const lowerUserSkills = userSkills.map((s) => s.toLowerCase());
  const lowerJobSkills = job.skills.map((s) => s.toLowerCase());
  const matched = lowerJobSkills.filter((s) =>
    lowerUserSkills.some((us) => us.includes(s) || s.includes(us))
  );
  if (lowerJobSkills.length > 0) {
    score += Math.round((matched.length / lowerJobSkills.length) * 35);
  }
  const titleLower = job.title.toLowerCase();
  if (preferredRoles.some((r) => titleLower.includes(r.toLowerCase()))) {
    score += 15;
  }
  if (workMode === 'Any' || job.workMode === workMode) {
    score += 5;
  }
  if (targetRegion === 'Both' || job.region === targetRegion) {
    score += 5;
  }
  return Math.min(98, Math.max(25, score));
}

export function DashboardView({
  onNavigate,
  onSearchJobs,
  onSelectJob,
}: DashboardViewProps) {
  const { profile, savedJobs, applications, activities, profileCompletion } = useAuth();
  const [quickSearch, setQuickSearch] = useState('');
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [insights, setInsights] = useState<CareerInsight[]>([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setJobsLoading(true);
      try {
        const regionParam =
          profile?.targetRegion && profile.targetRegion !== 'Both'
            ? `&region=${encodeURIComponent(profile.targetRegion)}`
            : '';
        const res = await getApi<{ jobs: JobListing[] }>(`/api/jobs?sourceType=all${regionParam}`);
        if (active) setJobs(res.jobs || []);
      } catch {
        if (active) setJobs([]);
      } finally {
        if (active) setJobsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [profile?.targetRegion]);

  const recommendedJobs = useMemo(() => {
    const skills = profile?.skills || [];
    const roles = profile?.preferredRoles || [];
    const workMode = profile?.workMode || 'Any';
    const region = profile?.targetRegion || 'India';
    return jobs
      .map((job) => ({
        job,
        overlap: computeLocalOverlapScore(job, skills, roles, workMode, region),
      }))
      .sort((a, b) => b.overlap - a.overlap)
      .slice(0, 4);
  }, [jobs, profile]);

  const submittedCount = useMemo(
    () => applications.filter((a) => a.status !== 'saved').length,
    [applications]
  );
  const interviewsCount = useMemo(
    () => applications.filter((a) => a.status === 'interview').length,
    [applications]
  );

  const pipelineChartData = useMemo(() => {
    const stages = [
      { key: 'saved', label: 'Saved' },
      { key: 'applied', label: 'Applied' },
      { key: 'assessment', label: 'Assessment' },
      { key: 'interview', label: 'Interview' },
      { key: 'offer', label: 'Offer' },
      { key: 'rejected', label: 'Rejected' },
    ];
    return stages.map((st) => ({
      stage: st.label,
      count: applications.filter((a) => a.status === st.key).length,
    }));
  }, [applications]);

  const fetchInsights = async () => {
    if (!profile) return;
    setInsightsLoading(true);
    setInsightsError(null);
    try {
      const res = await postApi<{ insights: CareerInsight[] }>('/api/ai/career-insights', {
        profile,
        stats: {
          savedJobsCount: savedJobs.length,
          applicationsSubmitted: submittedCount,
          interviewsScheduled: interviewsCount,
          profileCompletion,
        },
      });
      setInsights(res.insights || []);
    } catch (err) {
      setInsightsError(err instanceof Error ? err.message : 'Unable to load AI insights.');
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchJobs(quickSearch.trim());
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Search */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            {!avatarError ? (
              <img
                src="/src/assets/images/avatar_candidate_portrait_1796972976445.jpg"
                alt={profile?.fullName || 'Candidate profile'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                <User className="w-6 h-6 text-slate-500" />
              </div>
            )}
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">
                Welcome back, {profile?.fullName?.split(' ')[0] || 'Candidate'}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {[
                  profile?.experienceLevel,
                  profile?.preferredRoles?.slice(0, 2).join(', '),
                  profile?.targetRegion ? `${profile.targetRegion} Market` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickSearch} className="flex w-full lg:w-[420px] gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search roles, skills, or cities..."
                className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search Jobs
            </button>
          </form>
        </div>
      </section>

      {/* Real User Statistics */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Matched Listings</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {jobsLoading ? '—' : jobs.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Live + Demo catalog</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Saved Opportunities</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {savedJobs.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Bookmarked roles</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Applications Sent</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {submittedCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">Active submissions</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs text-slate-500">Interviews Scheduled</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 mt-1 tabular-nums">
            {interviewsCount}
          </p>
          <p className="text-xs text-slate-500 mt-1">In interview stage</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 lg:col-span-1">
          <p className="text-xs text-slate-500">Profile Completion</p>
          <p className="font-mono text-2xl font-semibold text-[#1E40AF] mt-1 tabular-nums">
            {profileCompletion}%
          </p>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="text-xs text-[#1E40AF] hover:underline mt-1 cursor-pointer"
          >
            Update details
          </button>
        </div>
      </section>

      {/* Main Split: Recommended Opportunities + Pipeline Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recommended Opportunities */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Recommended Opportunities
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Ranked by overlap with your profile skills and target roles
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse all
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {jobsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-24 rounded-lg bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : recommendedJobs.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-lg">
              <Compass className="w-6 h-6 text-slate-400 mx-auto mb-2" />
              <p className="text-sm text-slate-600">No job listings loaded yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('jobs')}
                className="mt-3 px-4 py-1.5 text-xs font-medium text-white bg-[#1E40AF] rounded-lg cursor-pointer"
              >
                Open Job Discovery
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {recommendedJobs.map(({ job, overlap }) => (
                <div key={job.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                      <span>{job.company}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.sourceType === 'live_api' ? job.sourceName : 'Demonstration Data'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectJob(job)}
                      className="text-sm font-semibold text-slate-900 hover:text-[#1E40AF] text-left cursor-pointer"
                    >
                      {job.title}
                    </button>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1">
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.employmentType}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.workMode}</span>
                      {job.salary && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{job.salary}</span>
                        </>
                      )}
                    </div>
                    {job.skills.length > 0 && (
                      <p className="text-xs text-slate-500 mt-1.5 truncate">
                        Skills: {job.skills.slice(0, 5).join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="font-mono text-xs font-semibold text-[#1E40AF] tabular-nums">
                      {overlap}% profile fit
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectJob(job)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Inspect Role
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Application Pipeline Chart & Activity */}
        <section className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Application Pipeline
                </h2>
                <p className="text-xs text-slate-500">Live breakdown from your tracker</p>
              </div>
              <BarChart3 className="w-4 h-4 text-slate-400" />
            </div>

            {applications.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-slate-200 rounded-lg">
                <Briefcase className="w-5 h-5 text-slate-400 mx-auto mb-2" />
                <p className="text-xs text-slate-600 mb-3">
                  Track your first application to visualize your recruitment funnel.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('tracker')}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E40AF] rounded-lg cursor-pointer"
                >
                  Open Tracker
                </button>
              </div>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={pipelineChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" fill="#1E40AF" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900 mb-1">
              Recent Activity
            </h2>
            <p className="text-xs text-slate-500 mb-4">Your latest recorded actions</p>
            {activities.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No activity recorded yet. Save a job, analyze a resume, or log an application.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activities.slice(0, 5).map((act) => (
                  <div key={act.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#1E40AF] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">{act.title}</p>
                      {act.description && (
                        <p className="text-xs text-slate-500 truncate">{act.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* AI Career Insights */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              AI Career Insights
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Actionable recommendations generated from your real profile and pipeline stats
            </p>
          </div>
          <button
            type="button"
            disabled={insightsLoading}
            onClick={() => void fetchInsights()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {insightsLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {insights.length > 0 ? 'Refresh Insights' : 'Generate AI Career Insights'}
          </button>
        </div>

        {insightsError && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg mb-4">
            {insightsError}
          </div>
        )}

        {insights.length === 0 && !insightsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('resume-analyzer')}
              className="text-left p-4 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors cursor-pointer"
            >
              <p className="text-xs font-medium text-[#1E40AF] mb-1">01. Audit Your Resume</p>
              <p className="text-sm font-medium text-slate-900">Upload PDF or DOCX for 8-point analysis</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('skill-gap')}
              className="text-left p-4 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors cursor-pointer"
            >
              <p className="text-xs font-medium text-[#1E40AF] mb-1">02. Check Skill Readiness</p>
              <p className="text-sm font-medium text-slate-900">Generate a roadmap for your target role</p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('interview-prep')}
              className="text-left p-4 border border-slate-200 rounded-lg hover:border-slate-300 transition-colors cursor-pointer"
            >
              <p className="text-xs font-medium text-[#1E40AF] mb-1">03. Rehearse Interviews</p>
              <p className="text-sm font-medium text-slate-900">Practice role-calibrated mock questions</p>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {insights.map((ins) => (
              <div key={ins.title} className="border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 mb-1.5">{ins.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{ins.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const validRoutes: AppRoute[] = [
                      'jobs', 'resume-analyzer', 'resume-builder', 'cover-letters',
                      'tracker', 'interview-prep', 'skill-gap', 'assistant', 'profile',
                    ];
                    const target = validRoutes.includes(ins.targetView as AppRoute)
                      ? (ins.targetView as AppRoute)
                      : 'jobs';
                    onNavigate(target);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E40AF] hover:underline cursor-pointer"
                >
                  {ins.actionLabel || 'Open module'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
