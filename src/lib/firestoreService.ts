import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  ActivityRecord,
  AssistantMessageRecord,
  CoverLetterRecord,
  InterviewSessionRecord,
  JobApplicationRecord,
  ResumeAnalysisResult,
  ResumeDocument,
  SavedJobRecord,
  UserProfile,
} from '../types';

function clampStr(val: string | undefined, max: number): string | undefined {
  if (val === undefined || val === null) return undefined;
  const trimmed = String(val).trim();
  return trimmed.slice(0, max);
}

function clampArr(arr: string[] | undefined, maxItems: number, maxLen = 80): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((s) => String(s).trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProfile(
  uid: string,
  profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}`;
  const sanitized = stripUndefined({
    uid,
    fullName: clampStr(profile.fullName, 120) || 'Candidate',
    email: clampStr(profile.email, 254) || 'user@example.com',
    education: clampStr(profile.education, 160),
    institution: clampStr(profile.institution, 180),
    graduationYear: clampStr(profile.graduationYear, 16),
    experienceLevel: profile.experienceLevel,
    preferredRoles: clampArr(profile.preferredRoles, 15, 80),
    preferredIndustries: clampArr(profile.preferredIndustries, 15, 80),
    skills: clampArr(profile.skills, 60, 60),
    preferredEmploymentTypes: clampArr(profile.preferredEmploymentTypes, 6, 40),
    preferredLocations: clampArr(profile.preferredLocations, 15, 80),
    workMode: profile.workMode,
    targetRegion: profile.targetRegion,
    expectedSalary: clampStr(profile.expectedSalary, 80),
    careerInterests: clampStr(profile.careerInterests, 1000),
    headline: clampStr(profile.headline, 200),
    onboardingCompleted: Boolean(profile.onboardingCompleted),
  });

  try {
    if (isNew) {
      await setDoc(doc(db, 'users', uid), {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function logActivity(
  uid: string,
  activity: Omit<ActivityRecord, 'id' | 'userId' | 'createdAt'>
): Promise<void> {
  const path = `users/${uid}/activities`;
  try {
    const payload = stripUndefined({
      userId: uid,
      type: activity.type,
      title: clampStr(activity.title, 180) || 'Activity',
      description: clampStr(activity.description, 400),
      createdAt: serverTimestamp(),
    });
    await addDoc(collection(db, 'users', uid, 'activities'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeActivities(
  uid: string,
  onData: (items: ActivityRecord[]) => void
): Unsubscribe {
  const path = `users/${uid}/activities`;
  const q = query(
    collection(db, 'users', uid, 'activities'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityRecord, 'id'>) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeSavedJobs(
  uid: string,
  onData: (items: SavedJobRecord[]) => void
): Unsubscribe {
  const path = `users/${uid}/savedJobs`;
  const q = query(
    collection(db, 'users', uid, 'savedJobs'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SavedJobRecord, 'id'>) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function saveJobBookmark(
  uid: string,
  job: Omit<SavedJobRecord, 'id' | 'userId' | 'createdAt'>
): Promise<void> {
  const docId = job.jobId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `users/${uid}/savedJobs/${docId}`;
  try {
    const payload = stripUndefined({
      userId: uid,
      jobId: clampStr(job.jobId, 140) || docId,
      title: clampStr(job.title, 200) || 'Role',
      company: clampStr(job.company, 160) || 'Company',
      location: clampStr(job.location, 160),
      employmentType: clampStr(job.employmentType, 60),
      workMode: clampStr(job.workMode, 40),
      salary: clampStr(job.salary, 100),
      sourceName: clampStr(job.sourceName, 80),
      sourceType: job.sourceType,
      applyUrl: clampStr(job.applyUrl, 500),
      skills: clampArr(job.skills, 25, 60),
      matchScore: typeof job.matchScore === 'number' ? Math.max(0, Math.min(100, Math.round(job.matchScore))) : undefined,
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', uid, 'savedJobs', docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeSavedJob(uid: string, savedDocId: string): Promise<void> {
  const path = `users/${uid}/savedJobs/${savedDocId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'savedJobs', savedDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeApplications(
  uid: string,
  onData: (items: JobApplicationRecord[]) => void
): Unsubscribe {
  const path = `users/${uid}/applications`;
  const q = query(
    collection(db, 'users', uid, 'applications'),
    where('userId', '==', uid),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<JobApplicationRecord, 'id'>) })));
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function createApplication(
  uid: string,
  appData: Omit<JobApplicationRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const path = `users/${uid}/applications`;
  try {
    const payload = stripUndefined({
      userId: uid,
      jobId: clampStr(appData.jobId, 140) || `manual-${Date.now()}`,
      jobTitle: clampStr(appData.jobTitle, 200) || 'Role',
      company: clampStr(appData.company, 160) || 'Company',
      location: clampStr(appData.location, 160),
      employmentType: clampStr(appData.employmentType, 60),
      workMode: clampStr(appData.workMode, 40),
      salary: clampStr(appData.salary, 100),
      sourceUrl: clampStr(appData.sourceUrl, 500),
      sourceName: clampStr(appData.sourceName, 80),
      status: appData.status,
      appliedDate: clampStr(appData.appliedDate, 40),
      interviewDate: clampStr(appData.interviewDate, 40),
      deadline: clampStr(appData.deadline, 40),
      notes: clampStr(appData.notes, 3000),
      matchScore: typeof appData.matchScore === 'number' ? Math.max(0, Math.min(100, Math.round(appData.matchScore))) : undefined,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const ref = await addDoc(collection(db, 'users', uid, 'applications'), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateApplication(
  uid: string,
  applicationId: string,
  patch: Partial<Pick<JobApplicationRecord, 'status' | 'appliedDate' | 'interviewDate' | 'deadline' | 'notes' | 'salary' | 'matchScore'>>
): Promise<void> {
  const path = `users/${uid}/applications/${applicationId}`;
  try {
    const cleanPatch = stripUndefined({
      status: patch.status,
      appliedDate: patch.appliedDate !== undefined ? clampStr(patch.appliedDate, 40) : undefined,
      interviewDate: patch.interviewDate !== undefined ? clampStr(patch.interviewDate, 40) : undefined,
      deadline: patch.deadline !== undefined ? clampStr(patch.deadline, 40) : undefined,
      notes: patch.notes !== undefined ? clampStr(patch.notes, 3000) : undefined,
      salary: patch.salary !== undefined ? clampStr(patch.salary, 100) : undefined,
      matchScore: typeof patch.matchScore === 'number' ? Math.max(0, Math.min(100, Math.round(patch.matchScore))) : undefined,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', uid, 'applications', applicationId), cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteApplication(uid: string, applicationId: string): Promise<void> {
  const path = `users/${uid}/applications/${applicationId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'applications', applicationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listResumes(uid: string): Promise<ResumeDocument[]> {
  const path = `users/${uid}/resumes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'resumes'),
      where('userId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ResumeDocument, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveResumeDoc(
  uid: string,
  resume: Omit<ResumeDocument, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const path = existingId ? `users/${uid}/resumes/${existingId}` : `users/${uid}/resumes`;
  const payload = stripUndefined({
    userId: uid,
    title: clampStr(resume.title, 140) || 'My Resume',
    templateStyle: resume.templateStyle,
    fullName: clampStr(resume.fullName, 120) || 'Candidate',
    email: clampStr(resume.email, 254),
    phone: clampStr(resume.phone, 40),
    location: clampStr(resume.location, 120),
    linkedin: clampStr(resume.linkedin, 240),
    github: clampStr(resume.github, 240),
    portfolio: clampStr(resume.portfolio, 240),
    summary: clampStr(resume.summary, 2500),
    skills: clampArr(resume.skills, 60, 60),
    experience: (resume.experience || []).slice(0, 20),
    education: (resume.education || []).slice(0, 15),
    projects: (resume.projects || []).slice(0, 20),
    certifications: clampArr(resume.certifications, 20, 140),
    achievements: clampArr(resume.achievements, 20, 200),
    rawText: clampStr(resume.rawText, 35000),
  });

  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'resumes', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    }
    const ref = await addDoc(collection(db, 'users', uid, 'resumes'), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteResumeDoc(uid: string, resumeId: string): Promise<void> {
  const path = `users/${uid}/resumes/${resumeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'resumes', resumeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveResumeAnalysis(
  uid: string,
  fileName: string,
  analysis: ResumeAnalysisResult,
  targetJobTitle?: string
): Promise<string> {
  const path = `users/${uid}/resumeAnalyses`;
  try {
    const payload = stripUndefined({
      userId: uid,
      fileName: clampStr(fileName, 200) || 'Resume',
      overallScore: Math.max(0, Math.min(100, Math.round(analysis.overallScore))),
      jobSpecificScore:
        typeof analysis.jobSpecificAnalysis?.compatibilityScore === 'number'
          ? Math.max(0, Math.min(100, Math.round(analysis.jobSpecificAnalysis.compatibilityScore)))
          : undefined,
      targetJobTitle: clampStr(targetJobTitle, 180),
      summaryVerdict: clampStr(analysis.summaryVerdict, 1200),
      reportPayload: {
        categories: analysis.categories,
        weakStatements: analysis.weakStatements,
        missingInfo: analysis.missingInfo,
        missingKeywords: analysis.missingKeywords,
        projectRecommendations: analysis.projectRecommendations,
        jobSpecificAnalysis: analysis.jobSpecificAnalysis || null,
      },
      createdAt: serverTimestamp(),
    });
    const ref = await addDoc(collection(db, 'users', uid, 'resumeAnalyses'), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listResumeAnalyses(uid: string) {
  const path = `users/${uid}/resumeAnalyses`;
  try {
    const q = query(
      collection(db, 'users', uid, 'resumeAnalyses'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCoverLetter(
  uid: string,
  letter: Omit<CoverLetterRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const path = existingId ? `users/${uid}/coverLetters/${existingId}` : `users/${uid}/coverLetters`;
  const payload = stripUndefined({
    userId: uid,
    jobTitle: clampStr(letter.jobTitle, 180) || 'Role',
    company: clampStr(letter.company, 160) || 'Company',
    tone: letter.tone,
    content: clampStr(letter.content, 12000) || '',
  });
  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'coverLetters', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    }
    const ref = await addDoc(collection(db, 'users', uid, 'coverLetters'), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function listCoverLetters(uid: string): Promise<CoverLetterRecord[]> {
  const path = `users/${uid}/coverLetters`;
  try {
    const q = query(
      collection(db, 'users', uid, 'coverLetters'),
      where('userId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CoverLetterRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteCoverLetter(uid: string, letterId: string): Promise<void> {
  const path = `users/${uid}/coverLetters/${letterId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'coverLetters', letterId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveInterviewSession(
  uid: string,
  session: Omit<InterviewSessionRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const path = existingId ? `users/${uid}/interviewSessions/${existingId}` : `users/${uid}/interviewSessions`;
  const payload = stripUndefined({
    userId: uid,
    role: clampStr(session.role, 160) || 'Interview Practice',
    company: clampStr(session.company, 160),
    interviewType: session.interviewType,
    difficulty: session.difficulty,
    averageScore:
      typeof session.averageScore === 'number'
        ? Math.max(0, Math.min(100, Math.round(session.averageScore)))
        : undefined,
    turns: (session.turns || []).slice(0, 25),
  });
  try {
    if (existingId) {
      await updateDoc(doc(db, 'users', uid, 'interviewSessions', existingId), {
        turns: payload.turns,
        averageScore: payload.averageScore,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    }
    const ref = await addDoc(collection(db, 'users', uid, 'interviewSessions'), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function listInterviewSessions(uid: string): Promise<InterviewSessionRecord[]> {
  const path = `users/${uid}/interviewSessions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'interviewSessions'),
      where('userId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InterviewSessionRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAssistantMessage(
  uid: string,
  sender: 'user' | 'assistant',
  content: string
): Promise<void> {
  const path = `users/${uid}/assistantMessages`;
  try {
    await addDoc(collection(db, 'users', uid, 'assistantMessages'), {
      userId: uid,
      sender,
      content: clampStr(content, 12000) || '',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAssistantMessages(uid: string): Promise<AssistantMessageRecord[]> {
  const path = `users/${uid}/assistantMessages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'assistantMessages'),
      where('userId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssistantMessageRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
