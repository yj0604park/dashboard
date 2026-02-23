import { useRoutes } from 'react-router-dom';
import router from 'src/router';

import AdapterDateFns from '@mui/lab/AdapterDateFns';
import LocalizationProvider from '@mui/lab/LocalizationProvider';

import { Box, CircularProgress, CssBaseline } from '@mui/material';
import ThemeProvider from './theme/ThemeProvider';
import { useContext, useEffect } from 'react';
import { UserContext } from 'src/contexts/UserContext';
import LoginPage from 'src/content/pages/Auth/LoginPage';

function App() {
  const content = useRoutes(router);
  const { authStatus } = useContext(UserContext);

  // Apollo errorLink 등이 dispatch하는 auth:required 이벤트를 수신.
  // 세션 만료 시 로그인 페이지로 전환 (hard redirect 없이).
  useEffect(() => {
    const handler = () => {
      // UserContext의 authStatus를 직접 바꿀 수 없으므로,
      // 페이지 새로고침으로 UserContext가 me/ 체크를 재실행하게 함.
      window.location.reload();
    };
    window.addEventListener('auth:required', handler);
    return () => window.removeEventListener('auth:required', handler);
  }, []);

  if (authStatus === 'loading') {
    return (
      <ThemeProvider>
        <CssBaseline />
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
          <CircularProgress />
        </Box>
      </ThemeProvider>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <ThemeProvider>
        <CssBaseline />
        <LoginPage />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <CssBaseline />
        {content}
      </LocalizationProvider>
    </ThemeProvider>
  );
}

export default App;
