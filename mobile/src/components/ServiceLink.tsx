import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { HostelService } from '../services/catalog';
import { colors, radius, space } from '../theme';
import { Body, IconTile } from './ui';

export function ServiceLink({ service, compact = false }: { service: HostelService; compact?: boolean }) {
  const router = useRouter();
  const navigate = () => router.push({ pathname: '/service/[module]', params: { module: service.id } });
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={service.label}
      onPress={navigate}
      style={({ pressed }) => [styles.link, compact && styles.compact, pressed && styles.pressed]}
    >
      <IconTile name={service.icon} />
      <View style={styles.copy}>
        <Text style={styles.title}>{service.label}</Text>
        {!compact ? <Body>{service.detail}</Body> : null}
      </View>
      {!compact ? <Ionicons name="chevron-forward" size={18} color={colors.secondary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, padding: space.md, gap: space.md, flexDirection: 'row', alignItems: 'center', minHeight: 70 },
  compact: { flexGrow: 1, flexBasis: '46%', flexDirection: 'column', alignItems: 'flex-start', minHeight: 104 },
  pressed: { backgroundColor: colors.soft },
  copy: { flexShrink: 1, gap: space.xs },
  title: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
