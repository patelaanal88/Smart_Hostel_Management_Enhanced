import {
  createContext, type PropsWithChildren, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from 'react';
import type { Credentials, Session, StudentProfile } from '../services/contracts';
import { studentApi } from '../services';
import { ApiError, sessionExpired } from '../services/http';

interface AuthValue {
  session: Session | null;
  profile: StudentProfile | null;
  profileLoading: boolean;
  profileError: string | null;
  notice: string | null;
  signIn(credentials: Credentials): Promise<void>;
  signOut(): void;
  refreshProfile(): Promise<void>;
  withSession<T>(operation: (token: string) => Promise<T>): Promise<T>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const activeSession = useRef<Session | null>(null);
  const requestNumber = useRef(0);

  const clearSession = useCallback((reason: string | null) => {
    activeSession.current = null;
    requestNumber.current++;
    setSession(null);
    setProfile(null);
    setProfileLoading(false);
    setProfileError(null);
    setNotice(reason);
  }, []);

  const refreshProfile = useCallback(async () => {
    const current = activeSession.current;
    if (!current) return;
    const request = ++requestNumber.current;
    const isCurrent = () => request === requestNumber.current && activeSession.current === current;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const next = await studentApi.profile(current.token);
      if (next.registrationNumber !== current.registrationNumber) {
        throw new ApiError('The backend returned a profile for a different student.');
      }
      if (isCurrent()) setProfile(next);
    } catch (error) {
      if (!isCurrent()) return;
      if (error instanceof ApiError && error.status === 401) {
        clearSession(sessionExpired);
      } else {
        setProfileError(error instanceof Error ? error.message : 'Could not load your profile.');
      }
    } finally {
      if (isCurrent()) setProfileLoading(false);
    }
  }, [clearSession]);

  const withSession = useCallback(async <T,>(operation: (token: string) => Promise<T>) => {
    const current = activeSession.current;
    if (!current) throw new ApiError(sessionExpired, 401);
    try {
      const result = await operation(current.token);
      if (activeSession.current !== current) throw new ApiError(sessionExpired, 401);
      return result;
    } catch (error) {
      if (activeSession.current === current && error instanceof ApiError && error.status === 401) {
        clearSession(sessionExpired);
      }
      throw error;
    }
  }, [clearSession]);

  const signIn = useCallback(async (credentials: Credentials) => {
    const next = await studentApi.signIn(credentials);
    activeSession.current = next;
    setSession(next);
    setNotice(null);
    void refreshProfile();
  }, [refreshProfile]);

  const signOut = useCallback(() => {
    const current = activeSession.current;
    clearSession(null);
    if (current) void studentApi.signOut(current.token).catch(() => {
      // Local sign-out is immediate. A disconnected backend session expires server-side.
    });
  }, [clearSession]);

  useEffect(() => {
    if (!session) return;
    const remaining = Math.max(0, Date.parse(session.expiresAt) - Date.now());
    const timer = setTimeout(() => {
      if (activeSession.current === session) clearSession(sessionExpired);
    }, remaining);
    return () => clearTimeout(timer);
  }, [session, clearSession]);

  const value = useMemo(() => ({
    session, profile, profileLoading, profileError, notice, signIn, signOut, refreshProfile, withSession,
  }), [session, profile, profileLoading, profileError, notice, signIn, signOut, refreshProfile, withSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider is required.');
  return auth;
}
