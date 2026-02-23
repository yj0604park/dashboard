import { FC, useState, createContext, useEffect, useCallback } from 'react';
import { getBackendBaseUrl } from 'src/utils/backendUrl';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type UserContextType = {
  userName: string;
  setUserName: (userName: string) => void;
  authStatus: AuthStatus;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

// eslint-disable-next-line @typescript-eslint/no-redeclare
export const UserContext = createContext<UserContextType>({} as UserContextType);

export const UserProvider: FC = ({ children }) => {
  const [userName, setUserName] = useState('');
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');

  // 앱 시작 시 현재 세션 상태 확인
  useEffect(() => {
    const backendUrl = getBackendBaseUrl();
    fetch(`${backendUrl}/api/auth/me/`, { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.authenticated) {
          setUserName(data.username);
          setAuthStatus('authenticated');
        } else {
          setAuthStatus('unauthenticated');
        }
      })
      .catch(() => setAuthStatus('unauthenticated'));
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const backendUrl = getBackendBaseUrl();
    const res = await fetch(`${backendUrl}/api/auth/login/`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || '로그인에 실패했습니다.');
    setUserName(data.username);
    setAuthStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    const backendUrl = getBackendBaseUrl();
    await fetch(`${backendUrl}/api/auth/logout/`, {
      method: 'POST',
      credentials: 'include'
    });
    setUserName('');
    setAuthStatus('unauthenticated');
  }, []);

  return (
    <UserContext.Provider value={{ userName, setUserName, authStatus, login, logout }}>
      {children}
    </UserContext.Provider>
  );
};
