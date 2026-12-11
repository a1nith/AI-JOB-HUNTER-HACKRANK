import React, { useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  ChevronDown,
  FileCheck2,
  FileText,
  Kanban,
  Layers,
  MessageSquare,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

const FEATURES = [
  {
    num: '01',
    title: 'AI-Powered Job Discovery',
    desc: 'Search live remote feeds and Indian or global role catalogs with filters for internships, fresher openings, work mode, and verified salary bands.',
    icon: Search,
    span: 'lg:col-span-2',
  },
  {
    num: '02',
    title: 'Smart Resume Analyzer',
    desc: 'Upload PDF or DOCX resumes for an 8-category audit, weak-bullet rewrites, missing keyword detection, and job-description compatibility checks.',
    icon: FileCheck2,
    span: 'lg:col-span-1',
  },
  {
    num: '03',
    title: 'AI Resume Builder',
    desc: 'Import parsed resume data or build from scratch with AI summary drafting, action-verb bullet polish, role optimization, and direct PDF export.',
    icon: FileText,
    span: 'lg:col-span-1',
  },
  {
    num: '04',
    title: 'Personalized Cover Letters',
    desc: 'Generate tailored letters grounded in your real projects and skills across Formal, Modern, Concise, or Enthusiastic tones.',
    icon: Sparkles,
    span: 'lg:col-span-1',
  },
  {
    num: '05',
    title: 'Intelligent Application Tracking',
    desc: 'Organize every application across Saved, Applied, Assessment, Interview, Offer, and Rejected stages with deadlines and interview notes.',
    icon: Kanban,
    span: 'lg:col-span-1',
  },
  {
    num: '06',
    title: 'AI Interview Coach',
    desc: 'Practice technical, behavioral, HR, or system design rounds calibrated to your experience level with structured answer feedback.',
    icon: MessageSquare,
    span: 'lg:col-span-1',
  },
  {
    num: '07',
    title: 'Skill Gap Analysis',
    desc: 'Compare your current stack against target roles to uncover priority missing skills, study timelines, and capstone project ideas.',
    icon: Target,
    span: 'lg:col-span-2',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Build your professional profile',
    desc: 'Share your education, graduation year, technical skills, preferred Indian or global locations, and target roles in under two minutes.',
  },
  {
    step: '02',
    title: 'Upload your resume',
    desc: 'Parse your PDF or DOCX resume to uncover structural gaps, strengthen vague bullet points, and populate your builder automatically.',
  },
  {
    step: '03',
    title: 'Discover AI-matched opportunities',
    desc: 'Filter internships, fresher roles, and experienced openings while seeing transparent skill alignments and missing competencies.',
  },
  {
    step: '04',
    title: 'Apply, track, and prepare for interviews',
    desc: 'Generate tailored cover letters, track every recruitment stage in one workspace, and rehearse role-specific interview rounds.',
  },
];

const FAQS = [
  {
    q: 'Who is AI Job Hunter built for?',
    a: 'AI Job Hunter supports college students seeking internships, freshers and recent graduates, entry-level engineers and analysts, experienced professionals, and career switchers across India and international markets.',
  },
  {
    q: 'Are the job listings live or sample data?',
    a: 'We integrate public job APIs (Remotive and Arbeitnow) for live remote and international listings alongside a clearly labelled Indian & global demonstration catalog. Every listing explicitly displays its source and direct application URL.',
  },
  {
    q: 'Does an AI resume or match score guarantee ATS or recruiter selection?',
    a: 'No. Compatibility scores and resume ratings are indicative estimates comparing your stated skills and text against a job description. Hiring decisions depend on employer criteria, timing, and interviews.',
  },
  {
    q: 'Can I import my existing PDF or DOCX resume into the builder?',
    a: 'Yes. Upload a PDF or DOCX in the Resume Analyzer, review the structured extraction, and click Import to Resume Builder to edit sections and export a clean PDF.',
  },
];

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);
  const [studioImgError, setStudioImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F8F9FB]/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            AI Job Hunter
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#audiences" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              Who It Helps
            </a>
            <a href="#faq" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-[1200px] mx-auto px-6 pt-14 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-[#1E40AF] mb-4">
              Career Intelligence Platform · India &amp; Global Markets
            </p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 leading-[1.08] mb-5 max-w-xl"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.65rem)', textWrap: 'balance' }}
            >
              Your Next Opportunity Starts With AI.
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-lg">
              AI Job Hunter brings together personalized job discovery, PDF and DOCX resume auditing,
              tailored resume and cover letter drafting, stage-by-stage application tracking, and
              structured interview coaching in one focused workspace.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Get Started
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Explore Features
              </a>
              <button
                type="button"
                onClick={onSignIn}
                className="text-sm font-medium text-slate-600 hover:text-slate-900 underline underline-offset-4 px-2 py-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-white flex flex-col">
              {!heroImgError ? (
                <img
                  src="/src/assets/images/hero_career_workspace_1796972977455.jpg"
                  alt="Modern career workspace desk with laptop and daylight"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-64 sm:h-72 lg:h-80 object-cover"
                />
              ) : (
                <div className="w-full h-64 sm:h-72 lg:h-80 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                  <Briefcase className="w-10 h-10 text-slate-500" />
                </div>
              )}
              <div className="p-6 border-t border-slate-200 bg-white flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Unified Command Workspace</p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">
                      Profile Alignment · Resume Audit · Application Pipeline
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                    7 Core Modules
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-500">Regional Default</p>
                    <p className="font-medium text-slate-900 mt-0.5">India &amp; Global</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Resume Input</p>
                    <p className="font-medium text-slate-900 mt-0.5">PDF &amp; DOCX</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Pipeline Stages</p>
                    <p className="font-medium text-slate-900 mt-0.5">6 Tracked States</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities / Bento Grid */}
      <section id="features" className="border-t border-slate-200 bg-white py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium text-[#1E40AF] mb-2">Core Capabilities</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 mb-3">
              Every stage of the job search in one coherent system
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Instead of juggling scattered spreadsheets, generic prompt windows, and disconnected job boards,
              each module shares context from your verified career profile.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.num}
                  className={`${feat.span} bg-[#F8F9FB] border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                      {feat.num}.
                    </span>
                    <Icon className="w-5 h-5 text-slate-700" />
                  </div>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Product Showcase Split */}
      <section className="border-t border-slate-200 bg-[#F8F9FB] py-20">
        <div className="max-w-[1200px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-white">
              {!studioImgError ? (
                <img
                  src="/src/assets/images/feature_resume_studio_1796972977428.jpg"
                  alt="Minimalist desk with laptop and printed resume document"
                  referrerPolicy="no-referrer"
                  onError={() => setStudioImgError(true)}
                  className="w-full h-72 object-cover"
                />
              ) : (
                <div className="w-full h-72 bg-slate-100 flex items-center justify-center">
                  <FileText className="w-10 h-10 text-slate-400" />
                </div>
              )}
            </div>
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-[#1E40AF] mb-2">Built for Honesty &amp; Clarity</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 mb-4">
              Transparent matching and actionable feedback — never inflated promises
            </h2>
            <p className="text-base text-slate-600 leading-relaxed mb-8">
              AI Job Hunter clearly distinguishes indicative AI compatibility scores from employer hiring
              outcomes, and separates live public API job feeds from curated demonstration listings.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-200 pt-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">
                  Grounded Resume Rewrites
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Improves clarity and action verbs based strictly on your actual projects and roles without inventing experience.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1">
                  Real User Metrics Only
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Your dashboard tracks your actual saved jobs, submitted applications, and interview schedules in Cloud Firestore.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-t border-slate-200 bg-white py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-medium text-[#1E40AF] mb-2">How It Works</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
              Four structured steps from profile to interview
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((item) => (
              <div key={item.step} className="border border-slate-200 rounded-xl p-6 bg-[#F8F9FB]">
                <span className="font-mono text-xs font-semibold text-[#1E40AF] tabular-nums">
                  Step {item.step}
                </span>
                <h3 className="font-display text-base font-semibold text-slate-900 mt-3 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who It Helps */}
      <section id="audiences" className="border-t border-slate-200 bg-[#F8F9FB] py-20">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-xl">
              <p className="text-xs font-medium text-[#1E40AF] mb-2">Designed for Every Career Stage</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
                Calibrated for Indian campuses, early careers, and global transitions
              </h2>
            </div>
            <Layers className="w-6 h-6 text-slate-400 hidden md:block" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                College Students &amp; Interns
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Turn academic capstones into crisp ATS-ready bullet points, identify missing internship
                prerequisites, and practice technical screening rounds.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Freshers &amp; Entry-Level Talent
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Target off-campus and entry-level roles across Bengaluru, Hyderabad, Pune, NCR, or remote
                international teams with tailored cover letters.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                Experienced &amp; Career Switchers
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Audit role-specific keyword gaps, map structured upskilling roadmaps for domain shifts,
                and track multi-stage interview loops.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-slate-200 bg-white py-20">
        <div className="max-w-[900px] mx-auto px-6">
          <div className="mb-10">
            <p className="text-xs font-medium text-[#1E40AF] mb-2">Frequently Asked Questions</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900">
              Clear answers before you begin
            </h2>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-base font-medium text-slate-900">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed pr-8">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final Conversion CTA */}
      <section className="border-t border-slate-200 bg-slate-900 text-white py-16">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              Ready to run a sharper, structured job search?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-xl">
              Create your account, set your target roles and skills, and bring your resume, applications,
              and interview preparation into one workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={onGetStarted}
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Create Free Account
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-slate-950 text-slate-400 py-10 border-t border-slate-800">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold text-white">AI Job Hunter</span>
            <span aria-hidden="true">·</span>
            <span>Career Intelligence Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
            <button type="button" onClick={onSignIn} className="hover:text-white transition-colors cursor-pointer">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
