import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { signIn } from './api';
import { clearSession, readSession, saveSession, type SessionUser } from './session';

type AuthContextValue = {
  ready: boolean;
  token: string | null;
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    readSession()
      .then((session) => {
        setToken(session.token);
        setUser(session.user);
      })
      .finally(() => setReady(true));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      token,
      user,
      login: async (email, password) => {
        const response = await signIn(email, password);
        if (!response.token) {
          throw new Error(response.message || 'Token de autenticação não recebido.');
        }
        await saveSession(response.token, response.user ?? null);
        setToken(response.token);
        setUser(response.user ?? null);
      },
      logout: async () => {
        await clearSession();
        setToken(null);
        setUser(null);
      },
    }),
    [ready, token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('AuthProvider ausente.');
  }
  return context;
}
