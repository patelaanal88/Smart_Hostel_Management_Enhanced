import { Redirect, useLocalSearchParams } from 'expo-router';
import { ProfileStatus } from '../../../components/ProfileStatus';
import { RoomCard } from '../../../components/RoomCard';
import { Header, ModeLabel, Page, StatusCard } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { hostelServices } from '../../../services/catalog';

export default function ServiceScreen() {
  const { module } = useLocalSearchParams<{ module: string }>();
  const { profile, profileLoading } = useAuth();
  const service = hostelServices.find(({ id }) => id === module);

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
      ) : <StatusCard icon={service.icon} title="Coming on Day 3" detail={service.detail} />}
    </Page>
  );
}
