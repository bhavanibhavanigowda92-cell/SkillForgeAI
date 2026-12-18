import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../firebase';
import {
  createStudentProfile,
  getStudentProfile,
  updateStudentProfile,
} from '../services/firestoreService';
import type { StudentProfile } from '../types';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  college: string;
  branch: string;
  semester: number;
  usn?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: StudentProfile | null;
  authReady: boolean;
  profileLoading: boolean;
  emailVerified: boolean;
  registerStudent: (payload: RegisterPayload) => Promise<{ verificationSent: boolean }>;
  loginStudent: (email: string, password: string) => Promise<void>;
  logoutStudent: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  saveStudentProfile: (updates: {
    name: string;
    college: string;
    branch: string;
    semester: number;
    usn?: string;
    skills: string[];
    programmingLanguages: string[];
    interests: string;
    careerGoal: string;
    knowledgeLevel: 'Beginner' | 'Intermediate' | 'Advanced';
  }) => Promise<void>;
  completeMissingProfile: (payload: Omit<RegisterPayload, 'password' | 'email'>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function mapAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in or reset your password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters with uppercase, lowercase, and a number.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Only registered student accounts can sign in.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method > Email/Password).';
    case 'auth/network-request-failed':
      return 'Network error while connecting to authentication service. Please check your connection.';
    default:
      return msg || 'Authentication request failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const loadProfileForUser = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }
    setProfileLoading(true);
    try {
      const existing = await getStudentProfile(firebaseUser.uid);
      setProfile(existing);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setEmailVerified(Boolean(firebaseUser?.emailVerified));
      setAuthReady(true);
      await loadProfileForUser(firebaseUser);
    });
    return unsubscribe;
  }, [loadProfileForUser]);

  const registerStudent = useCallback(async (payload: RegisterPayload) => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        payload.password
      );
      await updateProfile(credential.user, {
        displayName: payload.name.trim(),
      });

      let verificationSent = false;
      try {
        await sendEmailVerification(credential.user);
        verificationSent = true;
      } catch {
        verificationSent = false;
      }

      const created = await createStudentProfile(credential.user.uid, {
        name: payload.name,
        email: credential.user.email || normalizedEmail,
        college: payload.college,
        branch: payload.branch,
        semester: payload.semester,
        usn: payload.usn,
      });

      setProfile(created);
      setEmailVerified(Boolean(credential.user.emailVerified));
      return { verificationSent };
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }, []);

  const loginStudent = useCallback(async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      setEmailVerified(Boolean(cred.user.emailVerified));
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }, []);

  const logoutStudent = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setEmailVerified(false);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('You must be signed in to verify your email.');
    }
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(mapAuthError(error));
    }
  }, []);

  const refreshVerificationStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = Boolean(auth.currentUser.emailVerified);
    setEmailVerified(verified);
    return verified;
  }, []);

  const saveStudentProfile = useCallback(
    async (updates: {
      name: string;
      college: string;
      branch: string;
      semester: number;
      usn?: string;
      skills: string[];
      programmingLanguages: string[];
      interests: string;
      careerGoal: string;
      knowledgeLevel: 'Beginner' | 'Intermediate' | 'Advanced';
    }) => {
      if (!auth.currentUser) {
        throw new Error('Authentication required.');
      }
      await updateStudentProfile(auth.currentUser.uid, updates);
      if (auth.currentUser.displayName !== updates.name.trim()) {
        await updateProfile(auth.currentUser, { displayName: updates.name.trim() });
      }
      const fresh = await getStudentProfile(auth.currentUser.uid);
      setProfile(fresh);
    },
    []
  );

  const completeMissingProfile = useCallback(
    async (payload: Omit<RegisterPayload, 'password' | 'email'>) => {
      if (!auth.currentUser || !auth.currentUser.email) {
        throw new Error('Authentication required.');
      }
      const created = await createStudentProfile(auth.currentUser.uid, {
        name: payload.name,
        email: auth.currentUser.email,
        college: payload.college,
        branch: payload.branch,
        semester: payload.semester,
        usn: payload.usn,
      });
      setProfile(created);
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        profileLoading,
        emailVerified,
        registerStudent,
        loginStudent,
        logoutStudent,
        requestPasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
        saveStudentProfile,
        completeMissingProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
