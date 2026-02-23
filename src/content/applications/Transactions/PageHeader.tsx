import {
  Typography,
  Grid,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  SelectChangeEvent,
  CircularProgress
} from '@mui/material';

import { AccountState } from 'src/types/internal';
import { UserContext } from 'src/contexts/UserContext';
import { useCallback, useContext } from 'react';
import {
  useGetBankNodeQueryQuery,
  useGetSimpleAccountListQueryQuery,
  useGetAccountDetailQueryQuery,
  GetTransactionListQueryQueryVariables
} from 'src/__generated__/graphql';
import { ApolloQueryResult } from '@apollo/client';

interface HeaderProps {
  accountState: AccountState | undefined;
  setAccountState: (accountState: AccountState) => void;
  refetch: (
    variables?: GetTransactionListQueryQueryVariables
  ) => Promise<ApolloQueryResult<any>>;
}

function PageHeader({ accountState, setAccountState, refetch }: HeaderProps) {
  const { userName } = useContext(UserContext);

  const { data: bankData, loading: bankLoading } = useGetBankNodeQueryQuery();

  const { data: accountData, loading: accountLoading } =
    useGetSimpleAccountListQueryQuery({
      variables: { BankId: accountState?.bankId ?? '' },
      skip: !accountState?.bankId
    });

  const { refetch: refetchAccountDetail } = useGetAccountDetailQueryQuery();

  const handleBankChange = useCallback(
    (event: SelectChangeEvent<string>) => {
      const bankId = event.target.value;
      const bankNode = bankData?.bankRelay.edges.find(
        ({ node }) => node.id === bankId
      )?.node;
      setAccountState({
        bankId,
        bankName: bankNode?.name ?? '',
        accountCurrency: ''
      });
    },
    [bankData, setAccountState]
  );

  const handleAccountChange = useCallback(
    async (event: SelectChangeEvent<string>) => {
      const [accountId, accountName] = event.target.value.split(',');
      try {
        const { data: detail } = await refetchAccountDetail({
          AccountID: accountId
        });
        const accountDetail = detail?.accountRelay?.edges?.[0]?.node;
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
      } catch {
        // ignore
      }
    },
    [accountState, refetchAccountDetail, setAccountState, refetch]
  );

  const currentAccountValue =
    accountState?.accountId
      ? `${accountState.accountId},${accountState.accountName}`
      : '';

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
      </Grid>

      {/* Bank + Account selector row */}
      <Grid container alignItems="center" spacing={2}>
        <Grid item xs={12} sm={4}>
          <FormControl fullWidth variant="outlined">
            <InputLabel>은행 선택</InputLabel>
            {bankLoading ? (
              <CircularProgress size={20} sx={{ m: 2 }} />
            ) : (
              <Select
                value={accountState?.bankId ?? ''}
                onChange={handleBankChange}
                label="은행 선택"
              >
                {bankData?.bankRelay.edges.map(({ node: bank }) => (
                  <MenuItem key={bank.id} value={bank.id}>
                    {bank.name}
                  </MenuItem>
                ))}
              </Select>
            )}
          </FormControl>
        </Grid>

        <Grid item xs={12} sm={4}>
          <FormControl
            fullWidth
            variant="outlined"
            disabled={!accountState?.bankId}
          >
            <InputLabel>계좌 선택</InputLabel>
            {accountLoading ? (
              <CircularProgress size={20} sx={{ m: 2 }} />
            ) : (
              <Select
                value={currentAccountValue}
                onChange={handleAccountChange}
                label="계좌 선택"
              >
                {accountData?.accountRelay.edges.map(({ node: acc }) => (
                  <MenuItem key={acc.id} value={`${acc.id},${acc.name}`}>
                    {acc.name}
                  </MenuItem>
                ))}
              </Select>
            )}
          </FormControl>
        </Grid>
      </Grid>
    </Grid>
  );
}

export default PageHeader;
