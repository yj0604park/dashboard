import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from './LoginPage';
import { UserContext, AuthStatus } from 'src/contexts/UserContext';

const mockLogin = jest.fn();
const mockLogout = jest.fn();

function renderLoginPage(loginImpl = mockLogin) {
  return render(
    <UserContext.Provider
      value={{
        userName: '',
        setUserName: jest.fn(),
        authStatus: 'unauthenticated' as AuthStatus,
        login: loginImpl,
        logout: mockLogout
      }}
    >
      <LoginPage />
    </UserContext.Provider>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    mockLogin.mockReset();
    mockLogout.mockReset();
  });

  // ---------------------------------------------------------------------------
  // 렌더링
  // ---------------------------------------------------------------------------
  it('아이디와 비밀번호 입력 필드를 렌더한다', () => {
    renderLoginPage();
    expect(screen.getByLabelText(/아이디/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/비밀번호/i)).toBeInTheDocument();
  });

  it('로그인 버튼이 렌더된다', () => {
    renderLoginPage();
    expect(screen.getByRole('button', { name: /로그인/i })).toBeInTheDocument();
  });

  it('제목 텍스트가 표시된다', () => {
    renderLoginPage();
    expect(screen.getByText('Finance Dashboard')).toBeInTheDocument();
  });

  // ---------------------------------------------------------------------------
  // 버튼 비활성화 조건
  // ---------------------------------------------------------------------------
  it('초기 상태에서 로그인 버튼은 비활성화되어 있다', () => {
    renderLoginPage();
    expect(screen.getByRole('button', { name: /로그인/i })).toBeDisabled();
  });

  it('아이디만 입력하면 로그인 버튼은 비활성화 상태다', async () => {
    renderLoginPage();
    await userEvent.type(screen.getByLabelText(/아이디/i), 'admin');
    expect(screen.getByRole('button', { name: /로그인/i })).toBeDisabled();
  });

  it('아이디와 비밀번호 모두 입력하면 로그인 버튼이 활성화된다', async () => {
    renderLoginPage();
    await userEvent.type(screen.getByLabelText(/아이디/i), 'admin');
    await userEvent.type(screen.getByLabelText(/비밀번호/i), 'password');
    expect(screen.getByRole('button', { name: /로그인/i })).toBeEnabled();
  });

  // ---------------------------------------------------------------------------
  // 폼 제출
  // ---------------------------------------------------------------------------
  it('올바른 자격증명으로 login()을 호출한다', async () => {
    mockLogin.mockResolvedValueOnce(undefined);
    renderLoginPage();

    await userEvent.type(screen.getByLabelText(/아이디/i), 'admin');
    await userEvent.type(screen.getByLabelText(/비밀번호/i), 'secret');
    await userEvent.click(screen.getByRole('button', { name: /로그인/i }));

    await waitFor(() =>
      expect(mockLogin).toHaveBeenCalledWith('admin', 'secret')
    );
  });

  it('로그인 실패 시 에러 메시지를 표시한다', async () => {
    mockLogin.mockRejectedValueOnce(new Error('아이디 또는 비밀번호가 올바르지 않습니다.'));
    renderLoginPage();

    await userEvent.type(screen.getByLabelText(/아이디/i), 'admin');
    await userEvent.type(screen.getByLabelText(/비밀번호/i), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: /로그인/i }));

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('아이디 또는 비밀번호가 올바르지 않습니다.')
    );
  });

  it('에러 메시지 없을 때는 Alert를 표시하지 않는다', () => {
    renderLoginPage();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('로그인 중에는 입력 필드와 버튼이 비활성화된다', async () => {
    let resolveLogin: () => void;
    mockLogin.mockReturnValueOnce(new Promise<void>((r) => { resolveLogin = r; }));
    renderLoginPage();

    await userEvent.type(screen.getByLabelText(/아이디/i), 'admin');
    await userEvent.type(screen.getByLabelText(/비밀번호/i), 'pass');

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: /로그인/i }));
    });

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /로그인 중/i })).toBeInTheDocument()
    );
    expect(screen.getByLabelText(/아이디/i)).toBeDisabled();

    // 정리
    await act(async () => resolveLogin!());
  });

  // ---------------------------------------------------------------------------
  // 비밀번호 표시 토글
  // ---------------------------------------------------------------------------
  it('비밀번호 토글 버튼 클릭 시 type이 text로 바뀐다', async () => {
    renderLoginPage();
    const passwordInput = screen.getByLabelText(/비밀번호/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    const toggleBtn = screen.getByRole('button', { name: '' });
    await userEvent.click(toggleBtn);

    expect(passwordInput).toHaveAttribute('type', 'text');
  });
});
