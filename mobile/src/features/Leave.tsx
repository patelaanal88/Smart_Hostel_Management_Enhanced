import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform } from 'react-native';
import { Field, ServiceFeedback, Status, Success, useRefreshControl } from '../components/serviceUi';
import { AlertMessage, Body, Button, Card, Header, Heading, ModeLabel, Page, StatusCard } from '../components/ui';
import { useService } from '../hooks/useService';
import { useSubmission } from '../hooks/useSubmission';
import { studentApi } from '../services';

const localDate = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  .map((part) => String(part).padStart(2, '0')).join('-');
const localTime = (date: Date) => [date.getHours(), date.getMinutes()]
  .map((part) => String(part).padStart(2, '0')).join(':');

const labels = { from: 'Departure date', to: 'Return date', departure: 'Departure time', arrival: 'Return time' };
type PickerField = keyof typeof labels;

export function LeaveScreen() {
  const list = useService(studentApi.leaves);
  const form = useSubmission();
  const [reason, setReason] = useState('');
  const [dates, setDates] = useState<Partial<Record<PickerField, Date>>>({});
  const [picker, setPicker] = useState<PickerField | null>(null);

  function submit() {
    const { from, to, departure, arrival } = dates;
    if (!reason.trim() || !from || !to || !departure || !arrival) {
      form.setError('Enter a reason and select all dates and times.');
      return;
    }
    const fromDate = localDate(from);
    const toDate = localDate(to);
    const departureTime = localTime(departure);
    const arrivalTime = localTime(arrival);
    if (fromDate < localDate(new Date()) || toDate < fromDate || (toDate === fromDate && arrivalTime <= departureTime)) {
      form.setError('Select a current or future departure and a later return.');
      return;
    }
    void form.submit((token) => studentApi.submitLeave(token, { reason: reason.trim(), fromDate, toDate, departureTime, arrivalTime }),
      () => { setDates({}); setReason(''); setPicker(null); void list.refresh(); }, 'Leave application submitted.');
  }

  const datePicker = picker === 'from' || picker === 'to';
  return (
    <Page belowHeader keyboard refreshControl={useRefreshControl(list.busy && !!list.data, list.refresh)}>
      <ModeLabel />
      <Header title="Leave applications" subtitle="Request leave and check the decision." />
      <Card>
        <Heading>New application</Heading>
        <Field label="Reason" multiline maxLength={255} value={reason} onChangeText={setReason} editable={!form.busy} />
        {(Object.keys(labels) as PickerField[]).map((field) => {
          const value = dates[field];
          const formatted = value && (field === 'from' || field === 'to' ? localDate(value) : localTime(value));
          return <Button key={field} label={formatted ? `${labels[field]} · ${formatted}` : labels[field]}
            secondary busy={form.busy} onPress={() => setPicker(field)} />;
        })}
        {picker && <DateTimePicker
          mode={datePicker ? 'date' : 'time'}
          value={dates[picker] ?? (picker === 'to' ? dates.from : undefined) ?? new Date()}
          minimumDate={datePicker ? (picker === 'to' ? dates.from ?? new Date() : new Date()) : undefined}
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onValueChange={(_, value) => {
            setDates((previous) => ({ ...previous, [picker]: value }));
            if (Platform.OS !== 'ios') setPicker(null);
          }}
          onDismiss={() => setPicker(null)}
        />}
        {picker && Platform.OS === 'ios' && <Button label="Confirm selection" secondary onPress={() => {
          if (!dates[picker]) setDates((previous) => ({ ...previous, [picker]: picker === 'to' ? previous.from ?? new Date() : new Date() }));
          setPicker(null);
        }} />}
        {form.error && <AlertMessage message={form.error} />}
        {form.success && <Success message={form.success} />}
        <Button label="Apply for leave" busy={form.busy} onPress={submit} />
      </Card>
      <Heading>Leave history</Heading>
      <ServiceFeedback busy={list.busy && !list.data} error={list.error} retry={list.refresh} />
      {list.data?.map((item) => <Card key={item.id}>
        <Heading>{item.fromDate} to {item.toDate}</Heading><Status value={item.status} />
        <Body>{item.reason}</Body>
        <Body>Departure {item.departureTime} · Return {item.arrivalTime}</Body>
        {item.rejectReason && <Body>Admin note · {item.rejectReason}</Body>}
      </Card>)}
      {list.data?.length === 0 && <StatusCard icon="calendar-outline" title="No leave applications"
        detail="Your application history will appear here." />}
    </Page>
  );
}
