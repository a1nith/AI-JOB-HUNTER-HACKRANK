import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthView } from './components/AuthView';
import { OnboardingWizard } from './components/OnboardingWizard';
import { AppShell, type AppRoute } from './components/AppShell';
import { DashboardView } from './components/DashboardView';
import { JobDiscoveryView } from './components/JobDiscoveryView';
import { JobDetailsView } from './components/JobDetailsView';
import { ResumeAnalyzerView } from './components/ResumeAnalyzerView';
import { ResumeBuilderView } from './components/ResumeBuilderView';
import { CoverLetterGeneratorView } from './components/CoverLetterGeneratorView';
import { ApplicationTrackerView } from './components/ApplicationTrackerView';
import { InterviewPrepView } from './components/InterviewPrepView';
import { SkillGapView } from './components/SkillGapView';
import { CareerAssistantView } from './components/CareerAssistantView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import type { JobListing, ResumeAnalysisResult } from './types';

function AppRouter() {
  const { user, authReady, profile, profileLoading } = useAuth();
  const [authViewMode, setAuthViewMode] = useState<'landing' | 'login' | 'register'>('landing');
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [jobSearchQuery, setJobSearchQuery] = useState('');
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [coverLetterJob, setCoverLetterJob] = useState<JobListing | null>(null);
  const [skillGapJob, setSkillGapJob] = useState<JobListing | null>(null);
  const [importedResumeDraft, setImportedResumeDraft] = useState<{
    extracted: ResumeAnalysisResult['extractedProfile'];
    rawText?: string;
  } | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center">
        <div className="text-sm text-slate-600">Loading workspace...</div>
      </div>
    );
  }

  // Unauthenticated or unverified email -> Landing / Auth Gate
  if (!user || !user.emailVerified) {
    if (user && !user.emailVerified) {
      return (
        <AuthView
          initialMode="login"
          onBackToLanding={() => setAuthViewMode('landing')}
        />
      );
    }

    if (authViewMode === 'landing') {
      return (
        <LandingPage
          onGetStarted={() => setAuthViewMode('register')}
          onSignIn={() => setAuthViewMode('login')}
        />
      );
    }

    return (
      <AuthView
        initialMode={authViewMode}
        onBackToLanding={() => setAuthViewMode('landing')}
      />
    );
  }

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center">
        <div className="text-sm text-slate-600">Loading your career profile...</div>
      </div>
    );
  }

  // Onboarding Gate for first-time authenticated users
  if (!profile || !profile.onboardingCompleted) {
    return <OnboardingWizard />;
  }

  const handleSelectJob = (job: JobListing) => {
    setSelectedJob(job);
    setRoute('job-details');
  };

  return (
    <AppShell
      activeRoute={route}
      onNavigate={(next) => setRoute(next)}
      breadcrumbTitle={
        route === 'job-details' && selectedJob ? `${selectedJob.title} · ${selectedJob.company}` : undefined
      }
    >
      {route === 'dashboard' && (
        <DashboardView
          onNavigate={setRoute}
          onSearchJobs={(q) => {
            setJobSearchQuery(q);
            setRoute('jobs');
          }}
          onSelectJob={handleSelectJob}
        />
      )}

      {route === 'jobs' && (
        <JobDiscoveryView
          initialQuery={jobSearchQuery}
          onSelectJob={handleSelectJob}
        />
      )}

      {route === 'job-details' && selectedJob && (
        <JobDetailsView
          job={selectedJob}
          onBack={() => setRoute('jobs')}
          onDraftCoverLetter={(job) => {
            setCoverLetterJob(job);
            setRoute('cover-letters');
          }}
          onCheckSkillGap={(job) => {
            setSkillGapJob(job);
            setRoute('skill-gap');
          }}
        />
      )}

      {route === 'resume-analyzer' && (
        <ResumeAnalyzerView
          onImportToBuilder={(extracted, rawText) => {
            setImportedResumeDraft({ extracted, rawText });
            setRoute('resume-builder');
          }}
        />
      )}

      {route === 'resume-builder' && (
        <ResumeBuilderView
          importedDraft={importedResumeDraft}
          onClearImport={() => setImportedResumeDraft(null)}
        />
      )}

      {route === 'cover-letters' && (
        <CoverLetterGeneratorView prefillJob={coverLetterJob} />
      )}

      {route === 'tracker' && <ApplicationTrackerView />}

      {route === 'interview-prep' && <InterviewPrepView />}

      {route === 'skill-gap' && <SkillGapView prefillJob={skillGapJob} />}

      {route === 'assistant' && <CareerAssistantView />}

      {route === 'profile' && <ProfileSettingsView />}
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </ErrorBoundary>
  );
}
