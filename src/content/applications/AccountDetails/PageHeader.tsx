import {
  Typography,
  Button,
  Grid,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  Snackbar,
  Alert,
  CircularProgress,
  Stack
} from '@mui/material';

import AddTwoToneIcon from '@mui/icons-material/AddTwoTone';
import UpdateIcon from '@mui/icons-material/Update';
import { AccountState } from 'src/types/internal';
import { UserContext } from 'src/contexts/UserContext';
import { useCallback, useContext, useState } from 'react';
import {
  useGetAccountDetailQueryQuery,
  useGetSimpleAccountListQueryQuery,
  GetTransactionListQueryQueryVariables
} from 'src/__generated__/graphql';
import { ServerContext } from 'src/contexts/ServerContext';
import CreateMultipleTransactionDialog from './Dialog/CreateMultipleTransactionDialog';
import CreateMultipleStockTransactionDialog from './Dialog/CreateMultipleStockTransactionDialog';
import { ApolloQueryResult } from '@apollo/client';

interface HeaderProps {
  accountState: AccountState | undefined;
  setAccountState: (accountState: AccountState) => void;
  refetch: (variables?: GetTransactionListQueryQueryVariables) => Promise<ApolloQueryResult<any>>;
}

function PageHeader({ accountState, setAccountState, refetch }: HeaderProps) {
  const [openStock, setStockOpen] = useState(false);
  const [openMultiple, setOpenMultiple] = useState(false);
  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    message: string;
    severity: 'success' | 'error';
  }>({ open: false, message: '', severity: 'success' });

  const { userName } = useContext(UserContext);
  const { serverUrl } = useContext(ServerContext);

  const {
    error: errorAccount,
    data: dataAccount,
    refetch: refetchAccount
  } = useGetAccountDetailQueryQuery();

  const { loading, error, data } = useGetSimpleAccountListQueryQuery({
    variables: { BankId: String(accountState?.bankId ?? '') },
    skip: !accountState?.bankId
  });

  const handleAccountChange = useCallback(
    async (event: SelectChangeEvent<string>) => {
      const [accountId, accountName] = event.target.value.split(',');
      try {
        const { data: refetchedData } = await refetchAccount({ AccountID: accountId });
        const accountDetail = refetchedData?.accountRelay?.edges?.[0]?.node;
        if (!accountDetail) return;

        const newState: AccountState = {
          accountId,
          accountName,
          bankId: accountState?.bankId ?? '',
          bankName: accountState?.bankName ?? '',
          accountType: accountDetail.type,
          accountCurrency: accountDetail.currency
        };
        setAccountState(newState);
        await refetch({ AccountID: accountId });
      } catch (err) {
        setSnackbar({ open: true, message: '계좌 전환 중 오류가 발생했습니다.', severity: 'error' });
      }
    },
    [accountState, refetchAccount, refetch, setAccountState]
  );

  const updateAccountInfo = useCallback(
    (accountId: string) => async () => {
      try {
        const endpoint = `${serverUrl}update_balance/${accountId}`;
        const response = await fetch(endpoint, { method: 'GET', credentials: 'include' });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await refetch({ AccountID: accountId });
        setSnackbar({ open: true, message: '잔액이 업데이트되었습니다.', severity: 'success' });
      } catch (err) {
        setSnackbar({
          open: true,
          message: `잔액 업데이트 실패: ${err instanceof Error ? err.message : '알 수 없는 오류'}`,
          severity: 'error'
        });
      }
    },
    [serverUrl, refetch]
  );

  const currentSelectValue =
    accountState ? `${accountState.accountId},${accountState.accountName}` : '';

  return (
    <Grid container>
      {/* Title row */}
      <Grid container justifyContent="space-between" alignItems="center" mb={2}>
        <Grid item>
          <Typography variant="h3" component="h3" gutterBottom>
            거래 내역{accountState?.accountName ? ` — ${accountState.accountName}` : ''}
          </Typography>
          <Typography variant="subtitle2">
            {userName}, 최근 거래 내역입니다.
          </Typography>
        </Grid>

        <Grid item>
          <Stack direction="row" spacing={1}>
            {accountState?.accountType === 'STOCK' && (
              <>
                <Button
                  variant="contained"
                  startIcon={<AddTwoToneIcon fontSize="small" />}
                  onClick={() => setStockOpen(true)}
                >
                  주식 거래 추가
                </Button>
                <CreateMultipleStockTransactionDialog
                  open={openStock}
                  onModalClose={() => setStockOpen(false)}
                  bankId={accountState?.bankId}
                  bankName={accountState?.bankName}
                  accountId={accountState?.accountId}
                  accountName={accountState?.accountName}
                  accountCurrency={accountState?.accountCurrency}
                  refresh={() => refetch({ AccountID: accountState?.accountId })}
                />
              </>
            )}

            <Button
              variant="contained"
              startIcon={<AddTwoToneIcon fontSize="small" />}
              onClick={() => setOpenMultiple(true)}
            >
              거래 일괄 추가
            </Button>
            <CreateMultipleTransactionDialog
              open={openMultiple}
              onModalClose={() => setOpenMultiple(false)}
              bankId={accountState?.bankId}
              bankName={accountState?.bankName}
              accountId={accountState?.accountId}
              accountName={accountState?.accountName}
              refresh={accountState ? updateAccountInfo(accountState.accountId) : () => {}}
            />

            <Button
              variant="outlined"
              startIcon={<UpdateIcon fontSize="small" />}
              onClick={accountState ? updateAccountInfo(accountState.accountId) : undefined}
              disabled={!accountState}
            >
              잔액 갱신
            </Button>
          </Stack>
        </Grid>
      </Grid>

      {/* Account selector row */}
      <Grid container alignItems="center" spacing={2}>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth variant="outlined">
            <InputLabel>계좌 선택</InputLabel>
            {loading ? (
              <CircularProgress size={20} sx={{ m: 2 }} />
            ) : error || !data ? null : (
              <Select
                value={currentSelectValue}
                onChange={handleAccountChange}
                label="계좌 선택"
              >
                {data.accountRelay.edges.map(({ node: acc }) => (
                  <MenuItem key={acc.id} value={`${acc.id},${acc.name}`}>
                    {acc.name}
                  </MenuItem>
                ))}
              </Select>
            )}
          </FormControl>
        </Grid>
      </Grid>

      {/* Feedback snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
          severity={snackbar.severity}
          variant="filled"
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Grid>
  );
}

export default PageHeader;
