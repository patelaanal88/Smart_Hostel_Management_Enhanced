import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ServiceFeedback, Status } from '../../../components/serviceUi';
import { AlertMessage, Body, Button, Card, Header, Heading, ModeLabel, Page } from '../../../components/ui';
import { useSubmission } from '../../../hooks/useSubmission';
import { useService } from '../../../hooks/useService';
import { demoMode, studentApi } from '../../../services';
import { money } from '../../../utils/hostel';
import { receiptHtml } from '../../../utils/receipt';

function Receipt({ id }: { id: number }) {
  const load = useCallback((token: string) => studentApi.receipt(token, id), [id]);
  const receipt = useService(load);
  const share = useSubmission();
  const payment = receipt.data;

  async function shareReceipt(token: string) {
    if (!await Sharing.isAvailableAsync()) throw new Error('PDF sharing is unavailable on this device.');
    const verified = await studentApi.receipt(token, id);
    const file = await Print.printToFileAsync({ html: receiptHtml(verified, demoMode) });
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Share payment receipt' });
  }

  return (
    <Page belowHeader>
      <ModeLabel />
      <Header title="Payment receipt" subtitle={demoMode ? 'Synthetic demonstration receipt' : undefined} />
      <ServiceFeedback busy={receipt.busy} error={receipt.error} retry={receipt.refresh} />
      {payment && !receipt.error && <Card>
        <Heading>{money(payment.amount)}</Heading>
        <Status value="Verified" />
        <Body>Transaction reference · {payment.transactionId || 'Unavailable'}</Body>
        <Body>Payment date · {payment.paymentDate || 'Unavailable'}</Body>
        {share.error && <AlertMessage message={share.error} />}
        <Button label="Share or save PDF" busy={share.busy}
          onPress={() => void share.submit(shareReceipt, () => undefined, '')} />
      </Card>}
    </Page>
  );
}

export default function ReceiptRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const value = Number(id);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return <Redirect href={{ pathname: '/service/[module]', params: { module: 'fees' } }} />;
  }
  return <Receipt key={value} id={value} />;
}
