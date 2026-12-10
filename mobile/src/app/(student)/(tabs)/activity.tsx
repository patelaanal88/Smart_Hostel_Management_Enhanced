import { useRouter } from 'expo-router';
import { ServiceFeedback, Status, useRefreshControl } from '../../../components/serviceUi';
import { Body, Button, Card, Header, Heading, IconTile, ModeLabel, Page, StatusCard } from '../../../components/ui';
import { useService } from '../../../hooks/useService';
import { hostelServices } from '../../../services/catalog';
import { loadActivity } from '../../../services/overview';
import { activityItems, showTimestamp } from '../../../utils/hostel';

export default function ActivityScreen() {
  const router = useRouter();
  const activity = useService(loadActivity);
  const result = activity.data;
  const rows = result ? activityItems(result.complaints, result.leaves, result.fees) : [];
  return (
    <Page refreshControl={useRefreshControl(activity.busy && !!result, activity.refresh)}>
      <ModeLabel />
      <Header title="Activity" subtitle="Dated hostel records and their current status" />
      <ServiceFeedback busy={activity.busy && !result} error={activity.error} retry={activity.refresh} />
      {rows.map((item) => {
        const service = hostelServices.find((entry) => entry.id === item.module);
        return <Card key={`${item.module}-${item.id}`}>
          <IconTile name={service?.icon ?? 'time-outline'} />
          <Heading>{item.title}</Heading>
          <Body>{item.date.includes('T') ? showTimestamp(item.date) : item.date}</Body>
          <Status value={item.status} />
          <Button label={service?.label ?? 'Open service'} secondary
            onPress={() => router.push({ pathname: '/service/[module]', params: { module: item.module } })} />
        </Card>;
      })}
      {result && rows.length === 0 && <StatusCard icon="time-outline" title="No dated activity"
        detail="Records without dates remain available on their service screens." />}
    </Page>
  );
}
