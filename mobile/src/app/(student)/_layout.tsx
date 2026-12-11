import { Stack } from 'expo-router';
import { colors } from '../../theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function StudentLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.canvas }, headerTintColor: colors.primary, headerShadowVisible: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="service/[module]"
        options={{ title: 'Hostel services' }}
      />
      <Stack.Screen name="event/[id]" options={{ title: 'Hostel events' }} />
      <Stack.Screen name="receipt/[id]" options={{ title: 'Payment history' }} />
    </Stack>
  );
}
