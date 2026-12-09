import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { IconName } from '../../../components/ui';
import { colors } from '../../../theme';

export const unstable_settings = { initialRouteName: 'home' };

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'home', title: 'Home', icon: 'home-outline' },
  { name: 'services', title: 'Services', icon: 'grid-outline' },
  { name: 'activity', title: 'Activity', icon: 'time-outline' },
  { name: 'profile', title: 'Profile', icon: 'person-outline' },
];

export default function StudentTabs() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.secondary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontWeight: '600' },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen key={name} name={name} options={{
          title, tabBarIcon: ({ focused, size }) => <Ionicons name={icon} color={focused ? colors.primary : colors.secondary} size={size} />,
        }} />
      ))}
    </Tabs>
  );
}
