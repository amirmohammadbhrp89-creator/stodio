import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import { getOrCreateStudioSettings, saveStudioSettings, syncUserProfile } from '../services/firestoreService';
import { StudioSettings, UserProfile } from '../types/studio';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  settings: StudioSettings | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  dbOnline: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateSettings: (
    updates: Pick<
      StudioSettings,
      'defaultTextModel' | 'defaultVisualStyle' | 'defaultProjectLanguage' | 'preferredStorageProvider'
    >
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<StudioSettings | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [dbOnline, setDbOnline] = useState(true);

  useEffect(() => {
    testConnection().then((res) => {
      setDbOnline(res.online);
    });

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const [prof, sett] = await Promise.all([
            syncUserProfile(firebaseUser),
            getOrCreateStudioSettings(firebaseUser.uid),
          ]);
          setProfile(prof);
          setSettings(sett);
          setAuthError(null);
        } catch (err) {
          console.error('Profile sync error:', err);
          setAuthError('همگام‌سازی اطلاعات کاربری با خطا مواجه شد.');
        }
      } else {
        setProfile(null);
        setSettings(null);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('پنجره ورود گوگل قبل از تکمیل بسته شد.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('مرورگر پنجره ورود را مسدود کرد. لطفاً اجازه باز شدن پاپ‌آپ را بدهید.');
      } else {
        setAuthError('ورود با حساب گوگل انجام نشد. لطفاً دوباره تلاش کنید.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const updateSettings = async (
    updates: Pick<
      StudioSettings,
      'defaultTextModel' | 'defaultVisualStyle' | 'defaultProjectLanguage' | 'preferredStorageProvider'
    >
  ) => {
    if (!user) return;
    await saveStudioSettings(user.uid, updates);
    setSettings((prev) => ({
      ownerId: user.uid,
      ...(prev ?? {}),
      ...updates,
    }));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        settings,
        authReady,
        signingIn,
        authError,
        dbOnline,
        signInWithGoogle,
        logout,
        updateSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
