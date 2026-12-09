import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { ProfileStatus } from '../../../components/ProfileStatus';
import { Body, Button, Card, Header, Heading, IconTile, ModeLabel, Page } from '../../../components/ui';
import { useAuth } from '../../../context/AuthContext';
import { colors, space } from '../../../theme';

const fallback = 'Not provided';

export default function ProfileScreen() {
  const { session, profile, profileLoading, refreshProfile, signOut } = useAuth();

  const rows = [
    ['Student ID', session?.registrationNumber],
    ['Email', profile?.email],
    ['College', profile?.collegeName],
    ['Course / branch', profile?.branch],
    ['Allocated room', profile?.assignedRoom],
    ['Bed', profile?.assignedBed],
  ];

  return (
    <Page refreshControl={<RefreshControl refreshing={profileLoading && Boolean(profile)}
      onRefresh={() => void refreshProfile()} tintColor={colors.primary} />}>
      <ModeLabel />
      <Header title="Profile" />
      <ProfileStatus />
      {profile ? (
        <Card>
          <IconTile name="person-outline" />
          <Heading>{profile.name}</Heading>
          {rows.map(([label, value]) => (
            <View key={label} style={styles.row}>
              <Text style={styles.label}>{label}</Text>
              <Body>{value?.trim() || fallback}</Body>
            </View>
          ))}
        </Card>
      ) : null}
      <Button label="Sign out" danger onPress={signOut} />
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: space.md, gap: space.xs },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
});
