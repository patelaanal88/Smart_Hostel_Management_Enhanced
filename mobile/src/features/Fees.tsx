import { useRouter } from 'expo-router';
import { ServiceFeedback, Status, useRefreshControl } from '../components/serviceUi';
import { Body, Button, Card, Header, Heading, ModeLabel, Page, StatusCard } from '../components/ui';
import { useService } from '../hooks/useService';
import { studentApi } from '../services';
import { money } from '../utils/hostel';

export function FeesScreen() {
  const router = useRouter();
  const fees = useService(studentApi.fees);
  const details = fees.data;
  const fee = details?.breakdown;
  return (
    <Page belowHeader refreshControl={useRefreshControl(fees.busy && !!details, fees.refresh)}>
      <ModeLabel />
      <Header title="Hostel fees" subtitle="Fee breakdown and payment history" />
      <ServiceFeedback busy={fees.busy && !details} error={fees.error} retry={fees.refresh} />
      {details && <Card>
        <Heading>{details.roomCategory || 'Room category unavailable'}</Heading>
        {fee ? <>
          <Heading>{money(fee.total)}</Heading>
          <Body>Room rent · {money(fee.rent)}</Body>
          <Body>Mess · {money(fee.mess)}</Body>
          <Body>Electricity · {money(fee.electricity)}</Body>
          <Body>Maintenance · {money(fee.maintenance)}</Body>
        </> : <Body>A fee breakdown is currently unavailable.</Body>}
      </Card>}
      <Heading>Payment records</Heading>
      {details?.payments.map((payment) => <Card key={payment.id}>
        <Heading>{money(payment.amount)}</Heading><Status value={payment.status} />
        {payment.transactionId && <Body>Reference · {payment.transactionId}</Body>}
        <Body>{payment.paymentDate || 'Payment date unavailable'}</Body>
        {payment.status === 'SUCCESSFUL' && <Button secondary label="View receipt"
          onPress={() => router.push({ pathname: '/receipt/[id]', params: { id: payment.id } })} />}
      </Card>)}
      {details?.payments.length === 0 && <StatusCard icon="wallet-outline" title="No payments recorded"
        detail="Submitted payment records will appear here." />}
    </Page>
  );
}
