import { Pressable, RefreshControl, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, space } from '../theme';
import { AlertMessage, Button, Loading } from './ui';

export function Field({ label, ...input }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.secondary} {...input}
        style={[styles.input, input.multiline && styles.multiline]} />
    </View>
  );
}

export function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={[styles.choice, selected && styles.selected]}>
      <Text style={[styles.label, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

export function Status({ value }: { value: string }) {
  const tone = ['APPROVED', 'RESOLVED', 'SUCCESSFUL', 'VERIFIED'].includes(value?.toUpperCase()) ? styles.positive
    : ['FAILED', 'REJECTED'].includes(value?.toUpperCase()) ? styles.negative : styles.neutral;
  return <Text style={[styles.status, tone]}>{value || 'Status unavailable'}</Text>;
}

export function Success({ message }: { message: string }) {
  return <Text accessibilityLiveRegion="polite" style={[styles.status, styles.positive]}>{message}</Text>;
}

export function ServiceFeedback({ busy, error, retry }: { busy: boolean; error: string | null; retry: () => void }) {
  if (busy) return <Loading label="Loading records…" />;
  return error ? <><AlertMessage message={error} /><Button secondary label="Try again" onPress={retry} /></> : null;
}

export function useRefreshControl(busy: boolean, refresh: () => void) {
  return <RefreshControl refreshing={busy} onRefresh={refresh} tintColor={colors.primary} />;
}

export const wrapChoices = { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm } as const;

const styles = StyleSheet.create({
  field: { gap: space.sm },
  label: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  input: { minHeight: 48, backgroundColor: colors.canvas, borderColor: colors.line, borderWidth: 1,
    borderRadius: radius.field, padding: space.md, fontSize: 16, color: colors.ink },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  choice: { backgroundColor: colors.soft, padding: space.md, minHeight: 48, borderRadius: radius.field, justifyContent: 'center' },
  selected: { backgroundColor: colors.primary },
  selectedText: { color: colors.surface },
  status: { alignSelf: 'flex-start', paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.field,
    fontWeight: '700', fontSize: 14 },
  positive: { backgroundColor: '#E5F5EF', color: '#126549' },
  negative: { backgroundColor: colors.dangerSoft, color: colors.danger },
  neutral: { backgroundColor: colors.soft, color: colors.deep },
});
