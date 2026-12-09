import { Ionicons } from '@expo/vector-icons';
import { Redirect, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { AlertMessage, Body, Button, Header, ModeLabel, Page } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors, radius, space } from '../theme';

export default function WelcomeScreen() {
  const router = useRouter();
  const { session, notice } = useAuth();

  if (session) return <Redirect href="/home" />;

  return (
    <Page full>
      <View style={styles.mark} accessible={false}>
        <Ionicons name="home-outline" size={44} color={colors.surface} />
      </View>
      <ModeLabel />
      <Header title="Smart Hostel" />
      <Body>Find your room assignment, manage hostel requests, and keep track of campus life.</Body>
      {notice ? <AlertMessage message={notice} /> : null}
      <Button label="Continue to student sign-in" onPress={() => router.push('/login')} />
    </Page>
  );
}

const styles = StyleSheet.create({
  mark: { width: 92, height: 92, borderRadius: radius.card, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
});
