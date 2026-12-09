import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, PropsWithChildren, ReactElement, ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, View, type RefreshControlProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { demoMode } from '../services';
import { colors, radius, space } from '../theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Page({ children, full = false, keyboard = false, belowHeader = false, refreshControl }: PropsWithChildren<{
  full?: boolean;
  keyboard?: boolean;
  belowHeader?: boolean;
  refreshControl?: ReactElement<RefreshControlProps>;
}>) {
  const edges = belowHeader ? (['left', 'right', 'bottom'] as const)
    : full ? (['top', 'left', 'right', 'bottom'] as const) : (['top', 'left', 'right'] as const);
  return (
    <SafeAreaView style={styles.safe} edges={edges}>
      <KeyboardAvoidingView style={styles.safe} behavior={keyboard && Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.safe}
          refreshControl={refreshControl}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, full && styles.fullContent]}
        >
          <View style={styles.column}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Header({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerText}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.body}>{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export function Heading({ children }: PropsWithChildren) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function Body({ children }: PropsWithChildren) {
  return <Text style={styles.body}>{children}</Text>;
}

export function IconTile({ name, inverse = false }: { name: IconName; inverse?: boolean }) {
  return (
    <View accessible={false} style={[styles.iconTile, inverse && styles.inverseTile]}>
      <Ionicons name={name} size={23} color={inverse ? colors.surface : colors.primary} />
    </View>
  );
}

export function ModeLabel() {
  if (!demoMode) return null;
  return (
    <View style={styles.mode}>
      <Ionicons name="flask-outline" size={15} color={colors.demoInk} />
      <Text style={styles.modeText}>Demo mode</Text>
    </View>
  );
}

export function Card({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

export function Button({ label, onPress, busy = false, secondary = false, danger = false }: {
  label: string; onPress: () => void; busy?: boolean; secondary?: boolean; danger?: boolean;
}) {
  const foreground = danger ? colors.danger : secondary ? colors.primary : colors.surface;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, secondary && styles.secondaryButton, danger && styles.dangerButton,
        pressed && styles.pressed,
      ]}
    >
      {busy
        ? <ActivityIndicator color={foreground} />
        : <Text style={[styles.buttonText, { color: foreground }]}>{label}</Text>}
    </Pressable>
  );
}

export function AlertMessage({ message }: { message: string }) {
  return (
    <View style={styles.alert}>
      <Ionicons name="alert-circle-outline" color={colors.danger} size={20} />
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.alertText}>{message}</Text>
    </View>
  );
}

export function StatusCard({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return (
    <Card>
      <IconTile name={icon} />
      <Heading>{title}</Heading>
      <Body>{detail}</Body>
    </Card>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <Card>
      <View accessibilityLiveRegion="polite" style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
        <Body>{label}</Body>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xxl, alignItems: 'center' },
  fullContent: { flexGrow: 1, justifyContent: 'center' },
  column: { gap: space.lg, width: '100%', maxWidth: 560 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  headerText: { flex: 1, gap: space.xs },
  title: { fontSize: 32, fontWeight: '800', letterSpacing: -1, color: colors.ink },
  heading: { fontSize: 19, fontWeight: '700', color: colors.ink },
  body: { color: colors.secondary, fontSize: 15, lineHeight: 22, flexShrink: 1 },
  iconTile: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft, borderRadius: radius.field },
  inverseTile: { backgroundColor: '#FFFFFF23' },
  mode: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', backgroundColor: colors.demoSoft, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.pill },
  modeText: { color: colors.demoInk, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  card: { padding: space.lg, gap: space.md, borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  button: { minHeight: 52, paddingHorizontal: space.lg, paddingVertical: space.md, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary, borderRadius: radius.field },
  secondaryButton: { backgroundColor: colors.soft },
  dangerButton: { backgroundColor: colors.dangerSoft },
  buttonText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  pressed: { opacity: 0.78 },
  alert: { backgroundColor: colors.dangerSoft, borderRadius: radius.field, padding: space.md, gap: space.sm, flexDirection: 'row', alignItems: 'flex-start' },
  alertText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.danger },
  loading: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
