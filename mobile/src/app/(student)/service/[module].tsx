import { Redirect, useLocalSearchParams } from 'expo-router';
import { ProfileStatus } from '../../../components/ProfileStatus';
import { RoomCard } from '../../../components/RoomCard';
import { Header, ModeLabel, Page } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { EventsScreen } from '../../../features/Events';

import { ComplaintsScreen } from '../../../features/Complaints';
import { FeesScreen } from '../../../features/Fees';
import { LeaveScreen } from '../../../features/Leave';
import { MessScreen } from '../../../features/Mess';

export default function ServiceScreen() {
  const { module } = useLocalSearchParams<{ module: string }>();
  const { profile, profileLoading } = useAuth();

  if (module === 'mess') return <MessScreen />;
  if (module === 'complaints') return <ComplaintsScreen />;
  if (module === 'leave') return <LeaveScreen />;
  if (module === 'fees') return <FeesScreen />;
  if (module === 'events') return <EventsScreen />;
  if (module !== 'room') return <Redirect href="/services" />;

  return (
    <Page belowHeader>
      <ModeLabel />
      <Header title="Room details" />
      <RoomCard profile={profile} loading={profileLoading} />
      <ProfileStatus showLoading={false} />
    </Page>
  );
}
