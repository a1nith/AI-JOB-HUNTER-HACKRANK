import React, { useCallback, useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, ExternalLink, Filter, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getApi } from '../lib/apiClient';
import {
  createApplication,
  logActivity,
  removeSavedJob,
  saveJobBookmark,
} from '../lib/firestoreService';
import type { JobListing, ProviderStatus } from '../types';
import { computeLocalOverlapScore } from './DashboardView';

interface JobDiscoveryViewProps {
  initialQuery?: string;
  onSelectJob: (job: JobListing) => void;
}

export function JobDiscoveryView({ initialQuery = '', onSelectJob }: JobDiscoveryViewProps) {
  const { user, profile, savedJobs, applications } = useAuth();
  const [queryText, setQueryText] = useState(initialQuery);
  const [employmentType, setEmploymentType] = useState('All');
  const [workMode, setWorkMode] = useState('All');
  const [experienceLevel, setExperienceLevel] = useState('All');
  const [region, setRegion] = useState<string>(profile?.targetRegion === 'International' ? 'International' : 'All');
  const [sourceType, setSourceType] = useState<'all' | 'live_api' | 'demonstration'>('all');

  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (queryText.trim()) params.set('q', queryText.trim());
      if (employmentType !== 'All') params.set('employmentType', employmentType);
      if (workMode !== 'All') params.set('workMode', workMode);
      if (experienceLevel !== 'All') params.set('experienceLevel', experienceLevel);
      if (region !== 'All') params.set('region', region);
      params.set('sourceType', sourceType);

      const res = await getApi<{ jobs: JobListing[]; providers: ProviderStatus[] }>(
        `/api/jobs?${params.toString()}`
      );
      setJobs(res.jobs || []);
      setProviders(res.providers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not fetch opportunities.');
    } finally {
      setLoading(false);
    }
  }, [queryText, employmentType, workMode, experienceLevel, region, sourceType]);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  const isSaved = (jobId: string) => savedJobs.some((s) => s.jobId === jobId);
  const isTracked = (jobId: string) => applications.some((a) => a.jobId === jobId);

  const handleToggleSave = async (job: JobListing) => {
    if (!user) return;
    const existing = savedJobs.find((s) => s.jobId === job.id);
    if (existing && existing.id) {
      await removeSavedJob(user.uid, existing.id);
      setActionMsg(`Removed "${job.title}" from saved jobs.`);
    } else {
      const overlap = computeLocalOverlapScore(
        job,
        profile?.skills || [],
        profile?.preferredRoles || [],
        profile?.workMode || 'Any',
        profile?.targetRegion || 'India'
      );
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
        matchScore: overlap,
      });
      await logActivity(user.uid, {
        type: 'saved_job',
        title: `Saved ${job.title}`,
        description: `${job.company} · ${job.location}`,
      });
      setActionMsg(`Saved "${job.title}" to your bookmarks.`);
    }
  };

  const handleTrackApplication = async (job: JobListing) => {
    if (!user || isTracked(job.id)) return;
    const overlap = computeLocalOverlapScore(
      job,
      profile?.skills || [],
      profile?.preferredRoles || [],
      profile?.workMode || 'Any',
      profile?.targetRegion || 'India'
    );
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
      status: 'saved',
      deadline: job.deadline,
      matchScore: overlap,
    });
    await logActivity(user.uid, {
      type: 'application',
      title: `Added ${job.title} to tracker`,
      description: `${job.company} · Stage: Saved`,
    });
    setActionMsg(`Added "${job.title}" to your Application Tracker.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">AI Job Discovery</h1>
          <p className="text-sm text-slate-600 mt-1">
            Search live public feeds and curated India &amp; global demonstration listings.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {jobs.length} opportunities shown
        </span>
      </div>

      {/* Transparent Data Source Bar */}
      {providers.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
          <span className="font-medium text-slate-700">Sources:</span>
          {providers.map((p) => (
            <div key={p.id} className="flex items-center gap-2 text-slate-600">
              <span className="font-medium text-slate-900">{p.name}</span>
              <span aria-hidden="true">·</span>
              <span className={p.status === 'connected' ? 'text-emerald-700' : 'text-amber-700'}>
                {p.status === 'connected' ? `${p.count} loaded` : p.note}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchJobs();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search title, company, skill (React, Python, SQL), city, or industry..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E40AF]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs text-slate-500 mb-1">Market</label>
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">India &amp; Global</option>
              <option value="India">India Only</option>
              <option value="International">International Only</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Employment Type</label>
            <select
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Types</option>
              <option value="Internship">Internship</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Contract">Contract</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Work Mode</label>
            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Modes</option>
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="Onsite">Onsite</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Experience</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="All">All Levels</option>
              <option value="Intern">Student / Intern</option>
              <option value="Fresher">Fresher (0-1 yrs)</option>
              <option value="Entry">Entry-Level (1-3 yrs)</option>
              <option value="Mid">Mid-Level (3-6 yrs)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Data Source</label>
            <select
              value={sourceType}
              onChange={(e) =>
                setSourceType(e.target.value as 'all' | 'live_api' | 'demonstration')
              }
              className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">All Sources</option>
              <option value="live_api">Live Public APIs Only</option>
              <option value="demonstration">Demonstration Catalog</option>
            </select>
          </div>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between">
          <span>{actionMsg}</span>
          <button
            type="button"
            onClick={() => setActionMsg(null)}
            className="text-emerald-700 font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {/* Results List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Filter className="w-7 h-7 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">No matching listings found</h3>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Try clearing one of your active filters or broadening the location keyword.
          </p>
          <button
            type="button"
            onClick={() => {
              setQueryText('');
              setEmploymentType('All');
              setWorkMode('All');
              setExperienceLevel('All');
              setRegion('All');
              setSourceType('all');
            }}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E40AF] rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => {
            const overlap = computeLocalOverlapScore(
              job,
              profile?.skills || [],
              profile?.preferredRoles || [],
              profile?.workMode || 'Any',
              profile?.targetRegion || 'India'
            );
            const saved = isSaved(job.id);
            const tracked = isTracked(job.id);

            return (
              <article
                key={job.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                    <span className="truncate">
                      {job.company} ·{' '}
                      <span
                        className={
                          job.sourceType === 'live_api' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'
                        }
                      >
                        {job.sourceType === 'live_api' ? `Live · ${job.sourceName}` : 'Demonstration Listing'}
                      </span>
                    </span>
                    <span className="font-mono font-semibold text-[#1E40AF] tabular-nums shrink-0">
                      {overlap}% fit
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectJob(job)}
                    className="font-display text-base font-semibold text-slate-900 hover:text-[#1E40AF] text-left cursor-pointer"
                  >
                    {job.title}
                  </button>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1.5">
                    <span>{job.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.employmentType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.workMode}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.experienceLevel}</span>
                  </div>

                  {job.salary && (
                    <p className="text-xs font-mono text-slate-700 mt-1.5 tabular-nums">
                      Compensation: {job.salary}{' '}
                      {!job.salaryVerified && (
                        <span className="text-slate-400 font-sans">(Sample estimate)</span>
                      )}
                    </p>
                  )}

                  <p className="text-xs text-slate-600 leading-relaxed mt-3 line-clamp-2">
                    {job.description}
                  </p>

                  {job.skills.length > 0 && (
                    <p className="text-xs text-slate-500 mt-3 truncate">
                      Skills: {job.skills.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleToggleSave(job)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                        saved
                          ? 'bg-blue-50 text-[#1E40AF] border-blue-200'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      {saved ? 'Saved' : 'Save'}
                    </button>

                    <button
                      type="button"
                      disabled={tracked}
                      onClick={() => void handleTrackApplication(job)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                        tracked
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 cursor-default'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {tracked ? 'Tracked' : '+ Track'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {job.sourceType === 'live_api' && (
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-1"
                      >
                        Source
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectJob(job)}
                      className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Details &amp; AI Match
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
