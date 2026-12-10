import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AlertMessage, Body, Button, Card, Header, ModeLabel, Page } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { demoPassphrase, demoStudentId } from '../mocks/student';
import { demoMode } from '../services';
import { colors, radius, space } from '../theme';
import { normalizeStudentId, validateCredentials } from '../utils/credentials';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, notice } = useAuth();
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null);
  const submitting = useRef(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (submitting.current) return;
    const validation = validateCredentials(username, password);
    setError(validation);
    if (validation) return;

    submitting.current = true;
    setLoading(true);
    try {
      await signIn({ username: normalizeStudentId(username), password });
      setPassword('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Sign-in failed. Please try again.');
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <Page full keyboard>
      <Pressable
        accessibilityRole="button" accessibilityLabel="Back to welcome"
        disabled={loading}
        onPress={() => router.replace('/')}
        style={styles.back}
      >
        <Ionicons name="arrow-back" size={23} color={colors.primary} />
      </Pressable>
      <ModeLabel />
      <Header title="Student sign-in" subtitle="Use your hostel registration number." />
      <Card>
        <View style={styles.field}>
          <Text style={styles.label}>Registration number</Text>
          <TextInput
            accessibilityLabel="Registration number" autoCapitalize="characters" autoCorrect={false}
            autoComplete="username" placeholder="ST1234" placeholderTextColor={colors.secondary}
            value={username} onChangeText={setUsername} editable={!loading} returnKeyType="next"
            onSubmitEditing={() => passwordField.current?.focus()} style={styles.input}
          />
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.password}>
            <TextInput
              ref={passwordField} accessibilityLabel="Password" secureTextEntry={!visible}
              autoCapitalize="none" autoCorrect={false} autoComplete="current-password"
              placeholder="Enter your password" placeholderTextColor={colors.secondary}
              value={password} onChangeText={setPassword} editable={!loading}
              onSubmitEditing={() => void submit()} returnKeyType="go"
              style={[styles.input, styles.passwordInput]}
            />
            <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Hide password' : 'Show password'}
              onPress={() => setVisible((shown) => !shown)} style={styles.visibility}>
              <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.primary} />
            </Pressable>
          </View>
        </View>
        {error || notice ? <AlertMessage message={error ?? notice ?? ''} /> : null}
        <Button label="Sign in" onPress={() => void submit()} busy={loading} />
      </Card>
      {demoMode ? <Body>Demo only. Use {demoStudentId} and {demoPassphrase} to sign in with synthetic data.</Body> : null}
    </Page>
  );
}

const styles = StyleSheet.create({
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft, borderRadius: radius.field },
  field: { gap: space.sm },
  label: { color: colors.ink, fontWeight: '700', fontSize: 15 },
  input: { minHeight: 52, paddingHorizontal: space.md, paddingVertical: space.sm, borderColor: colors.line, borderWidth: 1, borderRadius: radius.field, fontSize: 16, color: colors.ink, backgroundColor: colors.canvas },
  password: { flexDirection: 'row', alignItems: 'center' },
  passwordInput: { flex: 1, paddingRight: 56 },
  visibility: { position: 'absolute', right: 2, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
