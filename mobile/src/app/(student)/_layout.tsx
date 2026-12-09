import { Stack } from 'expo-router';
import { colors } from '../../theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function StudentLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colors.canvas } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="service/[module]"
        options={{ title: 'Hostel services', headerTintColor: colors.primary, headerShadowVisible: false }}
      />
    </Stack>
  );
}
