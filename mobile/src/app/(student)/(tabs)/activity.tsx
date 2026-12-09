import { Header, ModeLabel, Page, StatusCard } from '../../../components/ui';

export default function ActivityScreen() {
  return (
    <Page>
      <ModeLabel />
      <Header title="Activity" />
      <StatusCard icon="time-outline" title="Coming on Day 3"
        detail="Complaint updates, leave decisions, and fee status will appear here when the service modules are connected." />
    </Page>
  );
}
