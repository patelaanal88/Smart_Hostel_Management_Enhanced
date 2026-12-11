import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ProfileStatus } from '../../../components/ProfileStatus';
import { RoomCard } from '../../../components/RoomCard';
import { ServiceLink } from '../../../components/ServiceLink';
import { Body, Button, Card, Header, Heading, ModeLabel, Page } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { hostelServices } from '../../../services/catalog';
import { useService } from '../../../hooks/useService';
import { studentApi } from '../../../services';
import { loadDashboard } from '../../../services/overview';
import { mealsFor, todayName } from '../../../utils/hostel';
import { ServiceFeedback } from '../../../components/serviceUi';
import { colors, space } from '../../../theme';

export default function HomeScreen() {
  const router = useRouter();
  const { profile, profileLoading, refreshProfile } = useAuth();
  const dashboard = useService(loadDashboard);
  const summary = dashboard.data;
  const events = useService(studentApi.events);
  const nextEvent = events.data?.upcoming[0];
  const firstName = profile?.name.trim().split(/\s+/)[0];

  return (
    <Page refreshControl={<RefreshControl refreshing={(profileLoading && Boolean(profile)) || (dashboard.busy && Boolean(summary)) || (events.busy && Boolean(events.data))}
      onRefresh={() => { void refreshProfile(); void dashboard.refresh(); void events.refresh(); }} tintColor={colors.primary} />}>
      <ModeLabel />
      <Header title={firstName ? `Welcome, ${firstName}` : 'Welcome'} subtitle="Your hostel at a glance" />
      <RoomCard profile={profile} loading={profileLoading} />
      <ProfileStatus showLoading={false} />
      <Heading>Hostel overview</Heading>
      <ServiceFeedback busy={dashboard.busy && !summary} error={dashboard.error} retry={dashboard.refresh} />
      {summary && <Card>
        <Body>Today’s menu · {mealsFor(summary.meals, todayName()).map((meal) => meal.itemName).join(', ') || 'No meals listed'}</Body>
        <Body>Pending complaints · {summary.complaints.filter(({ status }) => status === 'PENDING').length}</Body>
        <Body>Pending leave requests · {summary.leaves.filter(({ status }) => status === 'PENDING').length}</Body>
        <Body>Latest recorded payment · {summary.fees.payments[0]?.status || 'No record'}</Body>
      </Card>}
      {nextEvent && <Card>
        <Heading>Next hostel event</Heading>
        <Body>{nextEvent.title} · {nextEvent.date}</Body>
        <Button label="View event" secondary onPress={() => router.push({ pathname: '/event/[id]', params: { id: nextEvent.id } })} />
      </Card>}
      <Heading>Quick access</Heading>
      <View style={styles.grid}>
        {hostelServices.map((service) => <ServiceLink key={service.id} service={service} compact />)}
      </View>
      <Button label="View student profile" secondary onPress={() => router.navigate('/profile')} />
    </Page>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md } });
