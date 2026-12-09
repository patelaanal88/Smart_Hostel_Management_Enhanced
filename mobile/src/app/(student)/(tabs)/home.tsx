import { RefreshControl, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ProfileStatus } from '../../../components/ProfileStatus';
import { RoomCard } from '../../../components/RoomCard';
import { ServiceLink } from '../../../components/ServiceLink';
import { Button, Header, Heading, ModeLabel, Page } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { hostelServices } from '../../../services/catalog';
import { colors, space } from '../../../theme';

export default function HomeScreen() {
  const router = useRouter();
  const { profile, profileLoading, refreshProfile } = useAuth();
  const firstName = profile?.name.trim().split(/\s+/)[0];

  return (
    <Page refreshControl={<RefreshControl refreshing={profileLoading && Boolean(profile)}
      onRefresh={() => void refreshProfile()} tintColor={colors.primary} />}>
      <ModeLabel />
      <Header title={firstName ? `Welcome, ${firstName}` : 'Welcome'} subtitle="Your hostel at a glance" />
      <RoomCard profile={profile} loading={profileLoading} />
      <ProfileStatus showLoading={false} />
      <Heading>Quick access</Heading>
      <View style={styles.grid}>
        {hostelServices.map((service) => <ServiceLink key={service.id} service={service} compact />)}
      </View>
      <Button label="View student profile" secondary onPress={() => router.navigate('/profile')} />
    </Page>
  );
}

const styles = StyleSheet.create({ grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md } });
