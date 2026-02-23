import { Helmet } from 'react-helmet-async';
import PageHeader from './PageHeader';
import PageTitleWrapper from 'src/components/PageTitleWrapper';
import { Grid, Container, Typography } from '@mui/material';
import Footer from 'src/components/Footer';

import TransactionList from './TransactionList';
import { useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { AccountState } from 'src/types/internal';
import { useGetTransactionListQueryQuery } from 'src/__generated__/graphql';

function ApplicationsTransactions() {
  const { state: locationState } = useLocation() as { state: AccountState };
  const [accountState, setAccountState] = useState<AccountState | undefined>(
    locationState ?? undefined
  );

  // useEffect 를 사용해 render 중 setState 호출(무한 루프 위험)을 방지합니다.
  useEffect(() => {
    if (locationState && !accountState) {
      setAccountState(locationState);
    }
  }, [locationState]);

  const { loading, error, data, refetch } = useGetTransactionListQueryQuery({
    variables: { AccountID: String(accountState?.accountId ?? '') },
    skip: !accountState
  });

  if (!locationState && !accountState) {
    return (
      <>
        <Helmet>
          <title>Transactions - Applications</title>
        </Helmet>
        <PageTitleWrapper>
          <Typography variant="h3" component="h3" gutterBottom>
            계좌를 선택하지 않았습니다. Accounts 페이지에서 계좌를 선택해 주세요.
          </Typography>
        </PageTitleWrapper>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Transactions - Applications</title>
      </Helmet>
      <PageTitleWrapper>
        <PageHeader
          setAccountState={setAccountState}
          accountState={accountState}
          refetch={refetch}
        />
      </PageTitleWrapper>
      <Container maxWidth="lg">
        <Grid
          container
          direction="row"
          justifyContent="center"
          alignItems="stretch"
          spacing={3}
        >
          <Grid item xs={12}>
            <TransactionList loading={loading} error={error} data={data} />
          </Grid>
        </Grid>
      </Container>
      <Footer />
    </>
  );
}

export default ApplicationsTransactions;
