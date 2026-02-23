import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing';
import { MemoryRouter } from 'react-router-dom';
import AccountTable from './AccountTable';
import { GetAccountTypeQueryDocument } from 'src/__generated__/graphql';

// MUI 테마 의존성 처리
jest.mock('src/theme/ThemeProvider', () => ({ children }: any) => <>{children}</>);
jest.mock('src/components/Label', () => ({ children, color }: any) => (
  <span data-testid={`label-${color}`}>{children}</span>
));

// useTheme: AccountTable이 theme.colors 커스텀 확장을 사용하므로 mock 필요
jest.mock('@mui/material', () => ({
  ...jest.requireActual('@mui/material'),
  useTheme: () => ({
    colors: {
      primary: { lighter: '#e8eaff' },
      error: { lighter: '#ffe0e0' }
    },
    palette: {
      primary: { main: '#5569ff' },
      error: { main: '#FF1943' },
      text: { primary: '#111' }
    }
  })
}));

const typeQueryMock = {
  request: {
    query: GetAccountTypeQueryDocument,
    variables: {}
  },
  result: {
    data: {
      __type: {
        enumValues: [
          { name: 'CHECKING_ACCOUNT' },
          { name: 'SAVINGS_ACCOUNT' },
          { name: 'STOCK' }
        ]
      }
    }
  }
};

function makeEdge(id: string, name: string, type = 'CHECKING_ACCOUNT', isActive = true) {
  return {
    node: {
      id,
      name,
      type,
      isActive,
      currency: 'KRW',
      amount: '10000.00',
      bank: { id: 'b1', name: 'Test Bank' },
      lastUpdate: '2024-01-01T00:00:00Z',
      firstTransaction: '2024-01-01',
      lastTransaction: '2024-12-31'
    }
  };
}

function makeAccountList(count: number) {
  return {
    totalCount: count,
    edges: Array.from({ length: count }, (_, i) =>
      makeEdge(`acc-${i}`, `Account ${i}`, i % 2 === 0 ? 'CHECKING_ACCOUNT' : 'SAVINGS_ACCOUNT')
    ),
    pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: '', endCursor: '' }
  };
}

function renderAccountTable(accountList: any) {
  return render(
    <MemoryRouter>
      <MockedProvider mocks={[typeQueryMock]} addTypename={false}>
        <AccountTable accountList={accountList} />
      </MockedProvider>
    </MemoryRouter>
  );
}

describe('AccountTable', () => {
  // ---------------------------------------------------------------------------
  // 로딩 / 에러
  // ---------------------------------------------------------------------------
  it('타입 쿼리 로딩 중 스피너를 표시한다', () => {
    const accountList = makeAccountList(2);
    render(
      <MemoryRouter>
        <MockedProvider mocks={[typeQueryMock]} addTypename={false}>
          <AccountTable accountList={accountList} />
        </MockedProvider>
      </MemoryRouter>
    );
    // CircularProgress는 role="progressbar"로 접근 가능
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  // ---------------------------------------------------------------------------
  // 계좌 목록 렌더링
  // ---------------------------------------------------------------------------
  it('빈 계좌 목록에서 안내 문구를 표시한다', async () => {
    const emptyList = { totalCount: 0, edges: [], pageInfo: {} };
    renderAccountTable(emptyList);

    // 타입 쿼리 완료 대기
    await screen.findByText('계좌 목록');
    expect(screen.getByText('표시할 계좌가 없습니다.')).toBeInTheDocument();
  });

  it('계좌 이름이 테이블에 표시된다', async () => {
    const accountList = makeAccountList(2);
    renderAccountTable(accountList);

    await screen.findByText('Account 0');
    expect(screen.getByText('Account 1')).toBeInTheDocument();
  });

  it('계좌 이름이 accountDetails 페이지 링크로 렌더된다', async () => {
    const accountList = makeAccountList(1);
    renderAccountTable(accountList);

    await screen.findByText('Account 0');
    const link = screen.getByRole('link', { name: 'Account 0' });
    expect(link).toBeInTheDocument();
  });

  // ---------------------------------------------------------------------------
  // 페이지네이션
  // ---------------------------------------------------------------------------
  it('25개 초과 시 페이지네이션이 있고 첫 25개만 표시된다', async () => {
    const accountList = makeAccountList(30);
    renderAccountTable(accountList);

    await screen.findByText('Account 0');
    // 26번째 계좌는 표시되지 않아야 함
    expect(screen.queryByText('Account 25')).not.toBeInTheDocument();
  });

  it('페이지 수가 표시된다', async () => {
    const accountList = makeAccountList(30);
    renderAccountTable(accountList);

    await screen.findByText('Account 0');
    // MUI TablePagination은 "페이지당 행 수" 레이블과 row count를 렌더함
    expect(screen.getByText(/페이지당 행 수/i)).toBeInTheDocument();
  });

  // ---------------------------------------------------------------------------
  // 필터링
  // MUI Select는 role="button"으로 렌더되므로 mouseDown으로 열고 option을 클릭
  // ---------------------------------------------------------------------------
  it('계좌 타입 필터 선택 시 해당 타입만 표시된다', async () => {
    // CHECKING_ACCOUNT(짝수 인덱스)와 SAVINGS_ACCOUNT(홀수 인덱스) 혼합
    const accountList = makeAccountList(4);
    renderAccountTable(accountList);

    await screen.findByText('Account 0');

    // MUI Select: role="button"으로 열기, role="option"으로 선택
    const selectButton = screen.getByRole('button', { name: '전체' });
    fireEvent.mouseDown(selectButton);
    const option = await screen.findByRole('option', { name: 'CHECKING_ACCOUNT' });
    fireEvent.click(option);

    // CHECKING_ACCOUNT 계좌만 남아야 함 (0, 2번)
    expect(screen.getByText('Account 0')).toBeInTheDocument();
    expect(screen.getByText('Account 2')).toBeInTheDocument();
    expect(screen.queryByText('Account 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Account 3')).not.toBeInTheDocument();
  });

  it('"all" 필터 선택 시 모든 계좌가 표시된다', async () => {
    const accountList = makeAccountList(4);
    renderAccountTable(accountList);

    await screen.findByText('Account 0');

    // CHECKING_ACCOUNT 선택
    const selectButton = screen.getByRole('button', { name: '전체' });
    fireEvent.mouseDown(selectButton);
    const checkingOption = await screen.findByRole('option', { name: 'CHECKING_ACCOUNT' });
    fireEvent.click(checkingOption);

    // 다시 전체 선택
    const selectButton2 = screen.getByRole('button', { name: 'CHECKING_ACCOUNT' });
    fireEvent.mouseDown(selectButton2);
    const allOption = await screen.findByRole('option', { name: '전체' });
    fireEvent.click(allOption);

    expect(screen.getByText('Account 0')).toBeInTheDocument();
    expect(screen.getByText('Account 1')).toBeInTheDocument();
    expect(screen.getByText('Account 2')).toBeInTheDocument();
    expect(screen.getByText('Account 3')).toBeInTheDocument();
  });

  // ---------------------------------------------------------------------------
  // 상태 라벨
  // ---------------------------------------------------------------------------
  it('활성 계좌에 Active 라벨을 표시한다', async () => {
    const accountList = {
      totalCount: 1,
      edges: [makeEdge('a1', 'Active Account', 'CHECKING_ACCOUNT', true)],
      pageInfo: {}
    };
    renderAccountTable(accountList);

    await screen.findByText('Active Account');
    expect(screen.getByText('Active')).toBeInTheDocument();
  });

  it('비활성 계좌에 Inactive 라벨을 표시한다', async () => {
    const accountList = {
      totalCount: 1,
      edges: [makeEdge('a1', 'Inactive Account', 'CHECKING_ACCOUNT', false)],
      pageInfo: {}
    };
    renderAccountTable(accountList);

    await screen.findByText('Inactive Account');
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });
});
