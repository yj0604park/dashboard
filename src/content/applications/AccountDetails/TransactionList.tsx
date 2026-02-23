import {
  Card,
  CircularProgress,
  Alert,
  Box,
  Typography
} from '@mui/material';
import RecentOrdersTable from './RecentOrdersTable';
import { ApolloError } from '@apollo/client';
import { GetTransactionListQueryQuery } from 'src/__generated__/graphql';

interface TransactionListProps {
  loading: boolean;
  error: ApolloError | undefined;
  data: GetTransactionListQueryQuery | undefined;
}

function TransactionList({ loading, error, data }: TransactionListProps) {
  if (loading) {
    return (
      <Card>
        <Box display="flex" justifyContent="center" alignItems="center" p={4}>
          <CircularProgress />
        </Box>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Box p={3}>
          <Alert severity="error">
            거래 내역을 불러오지 못했습니다: {error.message}
          </Alert>
        </Box>
      </Card>
    );
  }

  if (!data || data.transactionRelay.edges.length === 0) {
    return (
      <Card>
        <Box p={4} textAlign="center">
          <Typography variant="body1" color="text.secondary">
            거래 내역이 없습니다.
          </Typography>
        </Box>
      </Card>
    );
  }

  return (
    <Card>
      <RecentOrdersTable transactionData={data} />
    </Card>
  );
}

export default TransactionList;
