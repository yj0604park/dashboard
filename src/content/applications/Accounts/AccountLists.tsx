import { Alert, Box, CircularProgress, Card, Typography } from '@mui/material';
import { useQuery } from '@apollo/client';
import { GetAccountNodeQuery } from 'src/queries/BankQuery';
import {
  GetAccountNodeQueryQuery,
  GetAccountNodeQueryQueryVariables
} from 'src/__generated__/graphql';
import AccountTable from './AccountTable';

interface AccountListProps {
  bankFilterId?: string | null;
}

function AccountList({ bankFilterId }: AccountListProps) {
  const variables: GetAccountNodeQueryQueryVariables = {
    After: '',
    BankId: bankFilterId != null ? String(bankFilterId) : null,
    IsActive: { exact: true, inList: null, isNull: null }
  };

  const { loading, error, data } = useQuery<
    GetAccountNodeQueryQuery,
    GetAccountNodeQueryQueryVariables
  >(GetAccountNodeQuery, { variables });

  if (loading) {
    return (
      <Card>
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      </Card>
    );
  }

  if (error) {
    return (
      <Box p={3}>
        <Alert severity="error">계좌 목록을 불러오지 못했습니다: {error.message}</Alert>
      </Box>
    );
  }

  if (!data || data.accountRelay.edges.length === 0) {
    return (
      <Card>
        <Box p={4} textAlign="center">
          <Typography variant="body1" color="text.secondary">
            계좌가 없습니다.
          </Typography>
        </Box>
      </Card>
    );
  }

  return <AccountTable accountList={data.accountRelay} />;
}

export default AccountList;
