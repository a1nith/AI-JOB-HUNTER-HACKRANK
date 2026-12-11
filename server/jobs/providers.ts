import type { JobListing, ProviderStatus } from '../../src/types/index.ts';
import { DEMONSTRATION_JOBS } from './demonstrationJobs.ts';

interface RemotiveApiJob {
  id: number;
  url: string;
  title: string;
  company_name: string;
  category: string;
  tags?: string[];
  job_type?: string;
  publication_date: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

interface ArbeitnowApiJob {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  tags?: string[];
  job_types?: string[];
  location: string;
  created_at: number;
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeEmploymentType(raw?: string): JobListing['employmentType'] {
  const val = (raw || '').toLowerCase();
  if (val.includes('intern')) return 'Internship';
  if (val.includes('part')) return 'Part-time';
  if (val.includes('contract') || val.includes('freelance')) return 'Contract';
  return 'Full-time';
}

function inferRegion(location: string): 'India' | 'International' {
  const l = location.toLowerCase();
  if (
    l.includes('india') ||
    l.includes('bengaluru') ||
    l.includes('bangalore') ||
    l.includes('hyderabad') ||
    l.includes('mumbai') ||
    l.includes('delhi') ||
    l.includes('pune') ||
    l.includes('chennai') ||
    l.includes('noida') ||
    l.includes('gurugram')
  ) {
    return 'India';
  }
  return 'International';
}

function extractSkillsFromText(text: string, tags: string[] = []): string[] {
  const known = [
    'React', 'TypeScript', 'JavaScript', 'Node.js', 'Python', 'Java', 'Go', 'SQL',
    'PostgreSQL', 'MongoDB', 'AWS', 'GCP', 'Docker', 'Kubernetes', 'Tailwind CSS',
    'Next.js', 'GraphQL', 'REST APIs', 'Figma', 'Git', 'PyTorch', 'TensorFlow',
    'FastAPI', 'Express', 'Redis', 'Terraform', 'Playwright', 'C++', 'Linux',
  ];
  const found = new Set<string>(tags.slice(0, 6).map((t) => t.trim()).filter(Boolean));
  const lower = text.toLowerCase();
  for (const skill of known) {
    if (lower.includes(skill.toLowerCase()) && found.size < 8) {
      found.add(skill);
    }
  }
  return Array.from(found).slice(0, 8);
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'AI-Job-Hunter/1.0' },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRemotiveJobs(search?: string): Promise<{ jobs: JobListing[]; status: ProviderStatus }> {
  const url = search
    ? `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(search)}&limit=15`
    : 'https://remotive.com/api/remote-jobs?limit=15';
  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as { jobs?: RemotiveApiJob[] };
    const rawJobs = Array.isArray(data.jobs) ? data.jobs.slice(0, 15) : [];
    const jobs: JobListing[] = rawJobs.map((item) => {
      const cleanDesc = stripHtml(item.description || '').slice(0, 1800);
      const location = item.candidate_required_location?.trim() || 'Worldwide Remote';
      return {
        id: `remotive-${item.id}`,
        title: item.title,
        company: item.company_name,
        location,
        region: inferRegion(location),
        employmentType: normalizeEmploymentType(item.job_type),
        workMode: 'Remote',
        experienceLevel: 'All / See Description',
        industry: item.category || 'Technology',
        salary: item.salary?.trim() || undefined,
        salaryVerified: Boolean(item.salary?.trim()),
        skills: extractSkillsFromText(`${item.title} ${cleanDesc}`, item.tags || []),
        description: cleanDesc || 'See original listing on Remotive for full role details.',
        requirements: [],
        responsibilities: [],
        postedDate: (item.publication_date || '').slice(0, 10) || 'Recent',
        sourceName: 'Remotive Live API',
        sourceType: 'live_api',
        applyUrl: item.url,
      };
    });
    return {
      jobs,
      status: {
        id: 'remotive',
        name: 'Remotive Public API',
        sourceType: 'live_api',
        status: 'connected',
        count: jobs.length,
        note: 'Live remote opportunities with direct attribution links.',
      },
    };
  } catch (error) {
    return {
      jobs: [],
      status: {
        id: 'remotive',
        name: 'Remotive Public API',
        sourceType: 'live_api',
        status: 'unavailable',
        count: 0,
        note: error instanceof Error ? `Unavailable (${error.message})` : 'Temporarily unreachable',
      },
    };
  }
}

async function fetchArbeitnowJobs(): Promise<{ jobs: JobListing[]; status: ProviderStatus }> {
  const url = 'https://www.arbeitnow.com/api/job-board-api';
  try {
    const res = await fetchWithTimeout(url);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as { data?: ArbeitnowApiJob[] };
    const rawJobs = Array.isArray(data.data) ? data.data.slice(0, 15) : [];
    const jobs: JobListing[] = rawJobs.map((item) => {
      const cleanDesc = stripHtml(item.description || '').slice(0, 1800);
      const location = item.location?.trim() || (item.remote ? 'Remote' : 'International');
      const posted = item.created_at
        ? new Date(item.created_at * 1000).toISOString().slice(0, 10)
        : 'Recent';
      return {
        id: `arbeitnow-${item.slug.slice(0, 80)}`,
        title: item.title,
        company: item.company_name,
        location,
        region: inferRegion(location),
        employmentType: normalizeEmploymentType(item.job_types?.[0]),
        workMode: item.remote ? 'Remote' : 'Onsite',
        experienceLevel: 'All / See Description',
        industry: item.tags?.[0] || 'Technology',
        salary: undefined,
        salaryVerified: false,
        skills: extractSkillsFromText(`${item.title} ${cleanDesc}`, item.tags || []),
        description: cleanDesc || 'See original listing on Arbeitnow for full role details.',
        requirements: [],
        responsibilities: [],
        postedDate: posted,
        sourceName: 'Arbeitnow Live API',
        sourceType: 'live_api',
        applyUrl: item.url,
      };
    });
    return {
      jobs,
      status: {
        id: 'arbeitnow',
        name: 'Arbeitnow Public API',
        sourceType: 'live_api',
        status: 'connected',
        count: jobs.length,
        note: 'Live international tech & hybrid opportunities.',
      },
    };
  } catch (error) {
    return {
      jobs: [],
      status: {
        id: 'arbeitnow',
        name: 'Arbeitnow Public API',
        sourceType: 'live_api',
        status: 'unavailable',
        count: 0,
        note: error instanceof Error ? `Unavailable (${error.message})` : 'Temporarily unreachable',
      },
    };
  }
}

// Short in-memory cache (5 minutes) so repeated filter requests feel instant & respect rate limits
let cachedLiveFetch: {
  timestamp: number;
  remotive: { jobs: JobListing[]; status: ProviderStatus };
  arbeitnow: { jobs: JobListing[]; status: ProviderStatus };
} | null = null;

export interface JobQueryFilters {
  q?: string;
  employmentType?: string;
  workMode?: string;
  experienceLevel?: string;
  region?: string;
  industry?: string;
  sourceType?: 'all' | 'live_api' | 'demonstration';
}

export async function discoverJobs(filters: JobQueryFilters = {}): Promise<{
  jobs: JobListing[];
  providers: ProviderStatus[];
}> {
  const now = Date.now();
  const useCache = cachedLiveFetch && now - cachedLiveFetch.timestamp < 5 * 60 * 1000 && !filters.q;

  let remotiveResult: { jobs: JobListing[]; status: ProviderStatus };
  let arbeitnowResult: { jobs: JobListing[]; status: ProviderStatus };

  if (useCache && cachedLiveFetch) {
    remotiveResult = cachedLiveFetch.remotive;
    arbeitnowResult = cachedLiveFetch.arbeitnow;
  } else {
    const [rem, arb] = await Promise.all([
      fetchRemotiveJobs(filters.q),
      fetchArbeitnowJobs(),
    ]);
    remotiveResult = rem;
    arbeitnowResult = arb;
    if (!filters.q) {
      cachedLiveFetch = {
        timestamp: now,
        remotive: remotiveResult,
        arbeitnow: arbeitnowResult,
      };
    }
  }

  const demoStatus: ProviderStatus = {
    id: 'demonstration',
    name: 'India & Global Demonstration Catalog',
    sourceType: 'demonstration',
    status: 'connected',
    count: DEMONSTRATION_JOBS.length,
    note: 'Curated sample listings clearly marked as demonstration data for Indian & global markets.',
  };

  let combined: JobListing[] = [
    ...DEMONSTRATION_JOBS,
    ...remotiveResult.jobs,
    ...arbeitnowResult.jobs,
  ];

  // Filter pipeline
  if (filters.sourceType && filters.sourceType !== 'all') {
    combined = combined.filter((job) => job.sourceType === filters.sourceType);
  }
  if (filters.region && filters.region !== 'All' && filters.region !== 'Both') {
    combined = combined.filter((job) => job.region === filters.region);
  }
  if (filters.employmentType && filters.employmentType !== 'All') {
    combined = combined.filter(
      (job) => job.employmentType.toLowerCase() === filters.employmentType?.toLowerCase()
    );
  }
  if (filters.workMode && filters.workMode !== 'All' && filters.workMode !== 'Any') {
    combined = combined.filter(
      (job) => job.workMode.toLowerCase() === filters.workMode?.toLowerCase()
    );
  }
  if (filters.experienceLevel && filters.experienceLevel !== 'All') {
    const exp = filters.experienceLevel.toLowerCase();
    combined = combined.filter(
      (job) =>
        job.experienceLevel.toLowerCase().includes(exp) ||
        job.experienceLevel === 'All / See Description'
    );
  }
  if (filters.industry && filters.industry !== 'All') {
    const ind = filters.industry.toLowerCase();
    combined = combined.filter((job) => job.industry.toLowerCase().includes(ind));
  }
  if (filters.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    const terms = q.split(/\s+/).filter(Boolean);
    combined = combined.filter((job) => {
      const haystack = `${job.title} ${job.company} ${job.location} ${job.industry} ${job.skills.join(' ')} ${job.description}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }

  return {
    jobs: combined,
    providers: [demoStatus, remotiveResult.status, arbeitnowResult.status],
  };
}
