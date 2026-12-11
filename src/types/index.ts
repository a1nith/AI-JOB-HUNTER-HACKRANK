export type ExperienceLevel =
  | 'Student / Intern'
  | 'Fresher (0-1 yrs)'
  | 'Entry-Level (1-3 yrs)'
  | 'Mid-Level (3-6 yrs)'
  | 'Senior (6+ yrs)'
  | 'Career Switcher';

export type WorkMode = 'Any' | 'Remote' | 'Hybrid' | 'Onsite';
export type TargetRegion = 'India' | 'International' | 'Both';
export type ApplicationStage =
  | 'saved'
  | 'applied'
  | 'assessment'
  | 'interview'
  | 'offer'
  | 'rejected';

export type CoverLetterTone = 'Formal' | 'Modern' | 'Concise' | 'Enthusiastic';
export type ResumeTemplateStyle = 'Modern Clean' | 'Executive Classic' | 'Technical Minimal';
export type InterviewType = 'Technical' | 'Behavioral' | 'HR & Culture' | 'System Design' | 'Mixed';
export type InterviewDifficulty = 'Fresher / Intern' | 'Mid-Level' | 'Senior';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  education?: string;
  institution?: string;
  graduationYear?: string;
  experienceLevel: ExperienceLevel;
  preferredRoles: string[];
  preferredIndustries: string[];
  skills: string[];
  preferredEmploymentTypes: string[];
  preferredLocations: string[];
  workMode: WorkMode;
  targetRegion: TargetRegion;
  expectedSalary?: string;
  careerInterests?: string;
  headline?: string;
  onboardingCompleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  region: 'India' | 'International';
  employmentType: 'Full-time' | 'Internship' | 'Part-time' | 'Contract';
  workMode: 'Remote' | 'Hybrid' | 'Onsite';
  experienceLevel: string;
  industry: string;
  salary?: string;
  salaryVerified: boolean;
  skills: string[];
  description: string;
  requirements: string[];
  responsibilities: string[];
  postedDate: string;
  deadline?: string;
  sourceName: string;
  sourceType: 'live_api' | 'demonstration';
  applyUrl: string;
}

export interface ProviderStatus {
  id: string;
  name: string;
  sourceType: 'live_api' | 'demonstration';
  status: 'connected' | 'unavailable';
  count: number;
  note: string;
}

export interface JobMatchResult {
  matchPercentage: number;
  matchingSkills: string[];
  missingSkills: string[];
  strengths: string[];
  areasForImprovement: string[];
  applicationRecommendations: string[];
  verdictSummary: string;
}

export interface ResumeExperienceItem {
  role: string;
  company: string;
  location: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface ResumeEducationItem {
  degree: string;
  institution: string;
  year: string;
  grade?: string;
}

export interface ResumeProjectItem {
  name: string;
  techStack: string;
  link?: string;
  bullets: string[];
}

export interface ResumeDocument {
  id?: string;
  userId: string;
  title: string;
  templateStyle: ResumeTemplateStyle;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
  skills: string[];
  experience: ResumeExperienceItem[];
  education: ResumeEducationItem[];
  projects: ResumeProjectItem[];
  certifications: string[];
  achievements: string[];
  rawText?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResumeCategoryScore {
  name: string;
  score: number;
  status: 'Strong' | 'Needs Polish' | 'Critical Gap';
  feedback: string;
}

export interface ResumeWeakStatement {
  original: string;
  improved: string;
  reason: string;
}

export interface ResumeAnalysisResult {
  extractedProfile: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    portfolio: string;
    summary: string;
    skills: string[];
    education: ResumeEducationItem[];
    experience: ResumeExperienceItem[];
    projects: ResumeProjectItem[];
    certifications: string[];
    achievements: string[];
  };
  overallScore: number;
  summaryVerdict: string;
  categories: ResumeCategoryScore[];
  weakStatements: ResumeWeakStatement[];
  missingInfo: string[];
  missingKeywords: string[];
  projectRecommendations: string[];
  jobSpecificAnalysis?: {
    compatibilityScore: number;
    matchingKeywords: string[];
    missingKeywords: string[];
    strengths: string[];
    improvements: string[];
  };
}

export interface SavedJobRecord {
  id?: string;
  userId: string;
  jobId: string;
  title: string;
  company: string;
  location?: string;
  employmentType?: string;
  workMode?: string;
  salary?: string;
  sourceName?: string;
  sourceType: 'live_api' | 'demonstration';
  applyUrl?: string;
  skills: string[];
  matchScore?: number;
  createdAt?: unknown;
}

export interface JobApplicationRecord {
  id?: string;
  userId: string;
  jobId: string;
  jobTitle: string;
  company: string;
  location?: string;
  employmentType?: string;
  workMode?: string;
  salary?: string;
  sourceUrl?: string;
  sourceName?: string;
  status: ApplicationStage;
  appliedDate?: string;
  interviewDate?: string;
  deadline?: string;
  notes?: string;
  matchScore?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CoverLetterRecord {
  id?: string;
  userId: string;
  jobTitle: string;
  company: string;
  tone: CoverLetterTone;
  content: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InterviewQuestionItem {
  id: string;
  question: string;
  category: string;
  whatInterviewersLookFor: string;
  hint: string;
}

export interface InterviewTurn {
  question: string;
  category: string;
  answer: string;
  score: number;
  strengths: string[];
  improvements: string[];
  sampleStrongAnswer: string;
}

export interface InterviewSessionRecord {
  id?: string;
  userId: string;
  role: string;
  company?: string;
  interviewType: InterviewType;
  difficulty: InterviewDifficulty;
  averageScore?: number;
  turns: InterviewTurn[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillGapResult {
  readinessScore: number;
  summary: string;
  matchedSkills: string[];
  criticalMissingSkills: {
    skill: string;
    priority: 'High' | 'Medium' | 'Foundational';
    reason: string;
    estimatedWeeks: number;
  }[];
  learningRoadmap: {
    phase: string;
    title: string;
    duration: string;
    actionItems: string[];
    recommendedProjectIdea: string;
  }[];
  certificationSuggestions: string[];
}

export interface ActivityRecord {
  id?: string;
  userId: string;
  type: 'profile' | 'resume' | 'application' | 'saved_job' | 'interview' | 'cover_letter';
  title: string;
  description?: string;
  createdAt?: unknown;
}

export interface AssistantMessageRecord {
  id?: string;
  userId: string;
  sender: 'user' | 'assistant';
  content: string;
  createdAt?: unknown;
}
