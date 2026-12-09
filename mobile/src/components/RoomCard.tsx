import { StyleSheet, Text, View } from 'react-native';
import type { StudentProfile } from '../services/contracts';
import { colors, radius, space } from '../theme';
import { IconTile } from './ui';

export function RoomCard({ profile, loading }: { profile: StudentProfile | null; loading: boolean }) {
  const room = profile?.assignedRoom?.trim();
  const bed = profile?.assignedBed?.trim();
  const detail = loading ? 'Loading room details…' : profile ? 'Room assignment pending' : 'Room details unavailable';
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <IconTile inverse name="bed-outline" />
        <Text style={styles.label}>Hostel assignment</Text>
      </View>
      <Text style={styles.value}>{room ? `Room ${room}` : detail}</Text>
      {room && bed ? <Text style={styles.bed}>Bed {bed}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, padding: space.xl, backgroundColor: colors.deep, gap: space.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xs },
  label: { fontSize: 15, fontWeight: '600', color: colors.pale, flexShrink: 1 },
  value: { color: colors.surface, fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  bed: { color: colors.pale, fontSize: 15 },
});
