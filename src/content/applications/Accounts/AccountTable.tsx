import { ChangeEvent, MouseEvent, useState } from 'react';
import { format } from 'date-fns';
import NumberHelper from 'src/functions/NumberHelper';
import {
  Alert,
  Tooltip,
  Divider,
  Card,
  Checkbox,
  CircularProgress,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TableContainer,
  Typography,
  useTheme,
  CardHeader,
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TablePagination,
  Grid
} from '@mui/material';
import { Link } from 'react-router-dom';

import Label from 'src/components/Label';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import {
  GetAccountNodeQueryQuery,
  useGetAccountTypeQueryQuery
} from 'src/__generated__/graphql';

interface RecentOrdersTableProps {
  className?: string;
  accountList: GetAccountNodeQueryQuery['accountRelay'];
}

interface StatusOption {
  id: string;
  name: string;
}

interface StatusEntry {
  text: string;
  color: 'error' | 'success' | 'warning' | 'primary' | 'secondary' | 'info' | 'black';
}

const STATUS_MAP: Record<string, StatusEntry> = {
  false: { text: 'Inactive', color: 'error' },
  true: { text: 'Active', color: 'success' }
};

const getStatusLabel = (accountStatus: boolean): JSX.Element => {
  const entry = STATUS_MAP[String(accountStatus)];
  return <Label color={entry.color}>{entry.text}</Label>;
};

const DEFAULT_ROWS_PER_PAGE = 25;

const AccountTable = ({ accountList }: RecentOrdersTableProps) => {
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(DEFAULT_ROWS_PER_PAGE);
  const [filters, setFilters] = useState<{ status: string | null }>({
    status: null
  });

  const { loading, error, data } = useGetAccountTypeQueryQuery();
  const theme = useTheme();

  const handleStatusChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setFilters((prev) => ({
      ...prev,
      status: e.target.value !== 'all' ? e.target.value : null
    }));
    setPage(0);
  };

  const handlePageChange = (_event: MouseEvent | null, newPage: number): void => {
    setPage(newPage);
  };

  const handleLimitChange = (event: ChangeEvent<HTMLInputElement>): void => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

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
      <Card>
        <Box p={3}>
          <Alert severity="error">계좌 타입 목록을 불러오지 못했습니다: {error.message}</Alert>
        </Box>
      </Card>
    );
  }

  const statusOptions: StatusOption[] = [
    { id: 'all', name: '전체' },
    ...data['__type'].enumValues.map((e) => ({ id: e.name, name: e.name }))
  ];

  // 필터 적용
  const filteredEdges = filters.status
    ? accountList.edges.filter((e) => e.node.type === filters.status)
    : accountList.edges;

  // 페이지네이션 적용
  const pagedEdges = filteredEdges.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <Card>
      <CardHeader
        action={
          <Grid container direction="row" spacing={2} width={300}>
            <Grid item xs={12}>
              <FormControl fullWidth variant="outlined">
                <InputLabel>계좌 타입</InputLabel>
                <Select
                  value={filters.status ?? 'all'}
                  onChange={handleStatusChange}
                  label="계좌 타입"
                  autoWidth
                >
                  {statusOptions.map((opt) => (
                    <MenuItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        }
        title="계좌 목록"
      />
      <Divider />
      <TableContainer>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">
                <Checkbox color="primary" />
              </TableCell>
              <TableCell>이름</TableCell>
              <TableCell>은행</TableCell>
              <TableCell>타입</TableCell>
              <TableCell>첫 거래</TableCell>
              <TableCell>마지막 거래</TableCell>
              <TableCell align="right">잔액</TableCell>
              <TableCell align="right">상태</TableCell>
              <TableCell align="right">액션</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pagedEdges.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  <Typography variant="body2" color="text.secondary" py={3}>
                    표시할 계좌가 없습니다.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              pagedEdges.map(({ node: account }) => (
                <TableRow hover key={account.id}>
                  <TableCell padding="checkbox">
                    <Checkbox color="primary" />
                  </TableCell>
                  <TableCell>
                    <Typography
                      variant="body1"
                      fontWeight="bold"
                      color="text.primary"
                      gutterBottom
                      noWrap
                    >
                      <Link
                        to="/management/accountDetails"
                        state={{
                          accountId: account.id,
                          accountName: account.name,
                          accountType: account.type,
                          bankId: account.bank.id,
                          bankName: account.bank.name,
                          accountCurrency: account.currency
                        }}
                      >
                        {account.name}
                      </Link>
                    </Typography>
                    {account.lastUpdate && (
                      <Typography variant="body2" color="text.secondary" noWrap>
                        {format(new Date(account.lastUpdate), 'yyyy-MM-dd HH:mm')}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Typography variant="body1" fontWeight="bold" color="text.primary" noWrap>
                      {account.bank.name}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body1" fontWeight="bold" color="text.primary" noWrap>
                      {account.type}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body1" color="text.primary" noWrap>
                      {account.firstTransaction ?? '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body1" color="text.primary" noWrap>
                      {account.lastTransaction ?? '-'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="body1" fontWeight="bold" color="text.primary" noWrap>
                      {NumberHelper.FormatString(account.amount, account.currency)}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">
                    {getStatusLabel(account.isActive)}
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="수정" arrow>
                      <IconButton
                        sx={{
                          '&:hover': { background: theme.colors.primary.lighter },
                          color: theme.palette.primary.main
                        }}
                        size="small"
                      >
                        <EditTwoToneIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="삭제" arrow>
                      <IconButton
                        sx={{
                          '&:hover': { background: theme.colors.error.lighter },
                          color: theme.palette.error.main
                        }}
                        size="small"
                      >
                        <DeleteTwoToneIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Box p={2}>
        <TablePagination
          component="div"
          count={filteredEdges.length}
          page={page}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[10, 25, 50]}
          onPageChange={handlePageChange}
          onRowsPerPageChange={handleLimitChange}
          labelRowsPerPage="페이지당 행 수"
        />
      </Box>
    </Card>
  );
};

export default AccountTable;
