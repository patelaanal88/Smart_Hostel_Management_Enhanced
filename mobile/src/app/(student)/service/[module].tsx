import { Redirect, useLocalSearchParams } from 'expo-router';
import { ProfileStatus } from '../../../components/ProfileStatus';
import { RoomCard } from '../../../components/RoomCard';
import { Header, ModeLabel, Page, StatusCard } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { hostelServices } from '../../../services/catalog';

import { ComplaintsScreen } from '../../../features/Complaints';
import { FeesScreen } from '../../../features/Fees';
import { LeaveScreen } from '../../../features/Leave';
import { MessScreen } from '../../../features/Mess';

export default function ServiceScreen() {
  const { module } = useLocalSearchParams<{ module: string }>();
  const { profile, profileLoading } = useAuth();
  const service = hostelServices.find(({ id }) => id === module);

  if (module === 'mess') return <MessScreen />;
  if (module === 'complaints') return <ComplaintsScreen />;
  if (module === 'leave') return <LeaveScreen />;
  if (module === 'fees') return <FeesScreen />;
  if (!service) return <Redirect href="/services" />;

  return (
    <Page belowHeader>
      <ModeLabel />
      <Header title={service.label} />
      {service.id === 'room' ? (
        <>
          <RoomCard profile={profile} loading={profileLoading} />
          <ProfileStatus showLoading={false} />
        </>
      ) : <StatusCard icon={service.icon} title="Events planned for Day 4" detail={service.detail} />}
    </Page>
  );
}
