import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  getUserProfile,
  logActivity,
  saveUserProfile,
  subscribeActivities,
  subscribeApplications,
  subscribeSavedJobs,
} from '../lib/firestoreService';
import type {
  ActivityRecord,
  JobApplicationRecord,
  SavedJobRecord,
  UserProfile,
} from '../types';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  profileLoading: boolean;
  savedJobs: SavedJobRecord[];
  applications: JobApplicationRecord[];
  activities: ActivityRecord[];
  profileCompletion: number;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (fullName: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUserVerification: () => Promise<boolean>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfileState: (
    next: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
    activityTitle?: string
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function computeProfileCompletion(profile: UserProfile | null): number {
  if (!profile) return 0;
  const checks = [
    Boolean(profile.fullName?.trim()),
    Boolean(profile.education?.trim()),
    Boolean(profile.institution?.trim()),
    Boolean(profile.graduationYear?.trim()),
    Boolean(profile.experienceLevel),
    (profile.preferredRoles?.length || 0) > 0,
    (profile.preferredIndustries?.length || 0) > 0,
    (profile.skills?.length || 0) > 0,
    (profile.preferredEmploymentTypes?.length || 0) > 0,
    (profile.preferredLocations?.length || 0) > 0,
    Boolean(profile.workMode),
    Boolean(profile.careerInterests?.trim()),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [savedJobs, setSavedJobs] = useState<SavedJobRecord[]>([]);
  const [applications, setApplications] = useState<JobApplicationRecord[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);

  const loadUserProfile = useCallback(async (currentUser: User) => {
    if (!currentUser.emailVerified) {
      setProfile(null);
      return;
    }
    setProfileLoading(true);
    try {
      const existing = await getUserProfile(currentUser.uid);
      if (existing) {
        setProfile(existing);
      } else {
        setProfile(null);
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser && nextUser.emailVerified) {
        void loadUserProfile(nextUser);
      } else {
        setProfile(null);
        setSavedJobs([]);
        setApplications([]);
        setActivities([]);
      }
    });
    return unsub;
  }, [loadUserProfile]);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) return;
    const unsubSaved = subscribeSavedJobs(user.uid, setSavedJobs);
    const unsubApps = subscribeApplications(user.uid, setApplications);
    const unsubAct = subscribeActivities(user.uid, setActivities);
    return () => {
      unsubSaved();
      unsubApps();
      unsubAct();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const registerEmail = useCallback(async (fullName: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (fullName.trim()) {
      await updateProfile(cred.user, { displayName: fullName.trim() });
    }
    await sendEmailVerification(cred.user);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshUserVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    setUser({ ...refreshed } as User);
    if (refreshed.emailVerified) {
      await loadUserProfile(refreshed);
      return true;
    }
    return false;
  }, [loadUserProfile]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setSavedJobs([]);
    setApplications([]);
    setActivities([]);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user && user.emailVerified) {
      await loadUserProfile(user);
    }
  }, [user, loadUserProfile]);

  const updateProfileState = useCallback(
    async (
      next: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>,
      activityTitle = 'Updated career profile'
    ) => {
      if (!user) throw new Error('Must be signed in to update profile.');
      const isNew = !profile;
      await saveUserProfile(user.uid, next, isNew);
      const refreshed = await getUserProfile(user.uid);
      setProfile(refreshed);
      await logActivity(user.uid, {
        type: 'profile',
        title: activityTitle,
        description: `${next.experienceLevel} · ${next.targetRegion} market`,
      });
    },
    [user, profile]
  );

  const profileCompletion = useMemo(() => computeProfileCompletion(profile), [profile]);

  const value: AuthContextValue = {
    user,
    authReady,
    profile,
    profileLoading,
    savedJobs,
    applications,
    activities,
    profileCompletion,
    signInWithGoogle,
    signInEmail,
    registerEmail,
    resetPassword,
    resendVerification,
    refreshUserVerification,
    logout,
    refreshProfile,
    updateProfileState,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
