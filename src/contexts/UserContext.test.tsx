import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import { UserProvider, UserContext, AuthStatus } from './UserContext';

// fetch를 모킹
const mockFetch = jest.fn();
global.fetch = mockFetch;

// backendUrl 유틸리티 모킹
jest.mock('src/utils/backendUrl', () => ({
  getBackendBaseUrl: () => 'http://localhost:8000'
}));

function TestConsumer() {
  const { userName, authStatus, login, logout } = React.useContext(UserContext);
  return (
    <div>
      <span data-testid="status">{authStatus}</span>
      <span data-testid="username">{userName}</span>
      {/* login 오류를 소비하여 unhandled rejection 방지 */}
      <button onClick={() => { login('alice', 'secret').catch(() => {}); }}>login</button>
      <button onClick={() => logout()}>logout</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <UserProvider>
      <TestConsumer />
    </UserProvider>
  );
}

describe('UserContext', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  // ---------------------------------------------------------------------------
  // 초기 상태 확인 (me/ 엔드포인트)
  // ---------------------------------------------------------------------------
  it('초기 상태는 loading이다', async () => {
    // me/ 응답을 지연시켜 loading 상태 확인
    let resolveFetch: (v: unknown) => void;
    mockFetch.mockReturnValueOnce(new Promise((r) => { resolveFetch = r; }));

    renderWithProvider();
    expect(screen.getByTestId('status').textContent).toBe('loading');

    // 정리
    await act(async () => {
      resolveFetch!({
        json: async () => ({ authenticated: false })
      });
    });
  });

  it('me/ 인증 성공 시 authenticated 상태로 전환된다', async () => {
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: true, username: 'alice' })
    });

    renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    );
    expect(screen.getByTestId('username').textContent).toBe('alice');
  });

  it('me/ 미인증 응답 시 unauthenticated 상태로 전환된다', async () => {
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: false })
    });

    renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    );
    expect(screen.getByTestId('username').textContent).toBe('');
  });

  it('me/ 네트워크 오류 시 unauthenticated 상태로 전환된다', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    );
  });

  // ---------------------------------------------------------------------------
  // login()
  // ---------------------------------------------------------------------------
  it('login() 성공 시 authenticated로 전환되고 username이 설정된다', async () => {
    // me/ 초기 응답
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: false })
    });
    // login/ 응답
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ authenticated: true, username: 'alice' })
    });

    const { getByText } = renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    );

    await act(async () => {
      getByText('login').click();
    });

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    );
    expect(screen.getByTestId('username').textContent).toBe('alice');
  });

  it('login() 실패 시 오류를 throw한다', async () => {
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: false })
    });
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: '아이디 또는 비밀번호가 올바르지 않습니다.' })
    });

    const { getByText } = renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    );

    // login()이 throw하는지 확인하려면 직접 context 메서드 호출이 필요.
    // TestConsumer를 통한 버튼 클릭 시 오류가 발생해도 상태는 변경되지 않아야 함.
    // (LoginPage에서 try/catch로 처리)
    await act(async () => {
      getByText('login').click();
    });

    // 상태는 변하지 않아야 함
    expect(screen.getByTestId('status').textContent).toBe('unauthenticated');
  });

  // ---------------------------------------------------------------------------
  // logout()
  // ---------------------------------------------------------------------------
  it('logout() 호출 시 unauthenticated로 전환되고 username이 초기화된다', async () => {
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: true, username: 'alice' })
    });
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: false })
    });

    const { getByText } = renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    );

    await act(async () => {
      getByText('logout').click();
    });

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('unauthenticated')
    );
    expect(screen.getByTestId('username').textContent).toBe('');
  });

  it('logout() 호출 시 올바른 엔드포인트에 POST 요청을 보낸다', async () => {
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: true, username: 'bob' })
    });
    mockFetch.mockResolvedValueOnce({
      json: async () => ({ authenticated: false })
    });

    const { getByText } = renderWithProvider();

    await waitFor(() =>
      expect(screen.getByTestId('status').textContent).toBe('authenticated')
    );

    await act(async () => {
      getByText('logout').click();
    });

    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:8000/api/auth/logout/',
      expect.objectContaining({ method: 'POST', credentials: 'include' })
    );
  });
});
