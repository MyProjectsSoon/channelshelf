import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut as fbSignOut,
  type UserCredential,
} from 'firebase/auth';
import { auth } from '../firebase';

export interface AppUser {
  uid: string;
  name: string;
  photo: string;
}

interface AuthValue {
  mode: 'firebase' | 'demo' | null;
  user: AppUser | null;
  loading: boolean;
  /** Google OAuth access token for the YouTube Data API (about 1 hour). */
  ytToken: string | null;
  error: string | null;
  signIn(): Promise<void>;
  startDemo(): void;
  signOut(): Promise<void>;
  /** Called when YouTube answers 401 — forces the "Reconnect" banner. */
  markTokenInvalid(): void;
}

const Ctx = createContext<AuthValue | null>(null);
const TOKEN_KEY = 'channelshelf-yt-token';
const DEMO_KEY = 'channelshelf-demo-on';
const YT_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';

function readToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const { token, exp } = JSON.parse(raw);
    return Date.now() < exp ? token : null;
  } catch {
    return null;
  }
}

function storeToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, JSON.stringify({ token, exp: Date.now() + 55 * 60_000 }));
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

function demoOn(): boolean {
  try {
    return localStorage.getItem(DEMO_KEY) === '1';
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<AuthValue['mode']>(demoOn() ? 'demo' : null);
  const [user, setUser] = useState<AppUser | null>(
    demoOn() ? { uid: 'demo', name: 'Demo user', photo: '' } : null,
  );
  const [loading, setLoading] = useState(!demoOn() && !!auth);
  const [ytToken, setYtToken] = useState<string | null>(demoOn() ? 'demo' : readToken());
  const [error, setError] = useState<string | null>(null);

  const takeCredential = useCallback((cred: UserCredential | null) => {
    const token = cred ? GoogleAuthProvider.credentialFromResult(cred)?.accessToken : null;
    if (token) {
      storeToken(token);
      setYtToken(token);
    }
  }, []);

  useEffect(() => {
    if (!auth || demoOn()) return;
    getRedirectResult(auth).then(takeCredential).catch((e) => setError(String(e.message ?? e)));
    return onAuthStateChanged(auth, (u) => {
      setUser(u ? { uid: u.uid, name: u.displayName ?? 'You', photo: u.photoURL ?? '' } : null);
      if (u) setMode('firebase');
      setLoading(false);
    });
  }, [takeCredential]);

  // Expire the in-memory token when its stored lifetime ends.
  useEffect(() => {
    if (mode !== 'firebase' || !ytToken) return;
    const t = setInterval(() => {
      if (!readToken()) setYtToken(null);
    }, 60_000);
    return () => clearInterval(t);
  }, [mode, ytToken]);

  const signIn = useCallback(async () => {
    if (!auth) return;
    setError(null);
    const provider = new GoogleAuthProvider();
    provider.addScope(YT_SCOPE);
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      takeCredential(await signInWithPopup(auth, provider));
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, provider);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError((e as Error).message);
      }
    }
  }, [takeCredential]);

  const startDemo = useCallback(() => {
    try {
      localStorage.setItem(DEMO_KEY, '1');
    } catch {
      /* ignore */
    }
    setMode('demo');
    setUser({ uid: 'demo', name: 'Demo user', photo: '' });
    setYtToken('demo');
  }, []);

  const signOut = useCallback(async () => {
    storeToken(null);
    setYtToken(null);
    if (mode === 'demo') {
      try {
        localStorage.removeItem(DEMO_KEY);
      } catch {
        /* ignore */
      }
      setUser(null);
      setMode(null);
      return;
    }
    if (auth) await fbSignOut(auth);
    setMode(null);
  }, [mode]);

  const markTokenInvalid = useCallback(() => {
    storeToken(null);
    setYtToken(null);
  }, []);

  const value = useMemo(
    () => ({ mode, user, loading, ytToken, error, signIn, startDemo, signOut, markTokenInvalid }),
    [mode, user, loading, ytToken, error, signIn, startDemo, signOut, markTokenInvalid],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}
