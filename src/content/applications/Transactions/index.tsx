import { Helmet } from 'react-helmet-async';
import PageHeader from './PageHeader';
import PageTitleWrapper from 'src/components/PageTitleWrapper';
import { Grid, Container } from '@mui/material';
import Footer from 'src/components/Footer';
import TransactionList from '../AccountDetails/TransactionList';
import { useState } from 'react';
import { AccountState } from 'src/types/internal';
import { useGetTransactionListQueryQuery } from 'src/__generated__/graphql';

function ApplicationsTransactions() {
  const [accountState, setAccountState] = useState<AccountState | undefined>(undefined);

  const { loading, error, data, refetch } = useGetTransactionListQueryQuery({
    variables: { AccountID: String(accountState?.accountId ?? '') },
    skip: !accountState?.accountId
  });

  return (
    <>
      <Helmet>
        <title>Transactions - Applications</title>
      </Helmet>
      <PageTitleWrapper>
        <PageHeader
          accountState={accountState}
          setAccountState={setAccountState}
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
