import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import { WorkspaceType } from '@creator-desk/shared';
import { useAuth } from '../../src/context/AuthContext';
import { colors, radii } from '../../src/theme/tokens';

export default function RegisterScreen() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [workspaceType, setWorkspaceType] = useState<WorkspaceType>('CREATOR');
  const [submitting, setSubmitting] = useState(false);

  async function handleRegister() {
    if (!name.trim() || !email.trim() || password.length < 8) {
      Alert.alert(
        'Check your details',
        'Name, valid email, and a password of at least 8 characters are required.',
      );
      return;
    }
    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        workspaceName: workspaceName.trim() || undefined,
        workspaceType,
      });
    } catch (err) {
      Alert.alert(
        'Registration failed',
        err instanceof Error ? err.message : 'Unable to create account.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.heading}>Launch your workspace</Text>
          <Text style={styles.subheading}>
            Start as an individual creator or set up a multi-creator agency.
          </Text>

          <View style={styles.card}>
            <Text style={styles.label}>Workspace type</Text>
            <View style={styles.segmentRow}>
              {(['CREATOR', 'AGENCY'] as WorkspaceType[]).map((type) => {
                const active = workspaceType === type;
                return (
                  <Pressable
                    key={type}
                    style={[styles.segment, active && styles.segmentActive]}
                    onPress={() => setWorkspaceType(type)}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active && styles.segmentTextActive,
                      ]}
                    >
                      {type === 'CREATOR' ? 'Solo Creator' : 'Talent Agency'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Full name</Text>
            <TextInput
              style={styles.input}
              placeholder="Palak Sharma"
              placeholderTextColor={colors.inkMuted}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Workspace name (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder={
                workspaceType === 'AGENCY'
                  ? 'Glow Talent Collective'
                  : "Palak's Creator Desk"
              }
              placeholderTextColor={colors.inkMuted}
              value={workspaceName}
              onChangeText={setWorkspaceName}
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="palak@creatordesk.app"
              placeholderTextColor={colors.inkMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Text style={styles.label}>Password (min 8 chars)</Text>
            <TextInput
              style={styles.input}
              placeholder="Create a strong password"
              placeholderTextColor={colors.inkMuted}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <Pressable
              style={[styles.primaryBtn, submitting && styles.disabledBtn]}
              onPress={handleRegister}
              disabled={submitting}
            >
              <Text style={styles.primaryBtnText}>
                {submitting ? 'Creating workspace...' : 'Create workspace'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" style={styles.footerLink}>
              Sign in
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  container: { flexGrow: 1, padding: 24, justifyContent: 'center' },
  heading: {
    fontSize: 30,
    fontWeight: '900',
    color: colors.ink,
    marginBottom: 8,
  },
  subheading: {
    fontSize: 15,
    color: colors.inkMuted,
    marginBottom: 20,
    lineHeight: 22,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  segmentRow: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  segment: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  segmentActive: {
    backgroundColor: colors.violetSoft,
    borderColor: colors.violet,
  },
  segmentText: { fontWeight: '700', color: colors.inkMuted, fontSize: 14 },
  segmentTextActive: { color: colors.violet },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.ink,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: colors.ink,
  },
  primaryBtn: {
    backgroundColor: colors.violet,
    borderRadius: radii.md,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 20,
  },
  disabledBtn: { opacity: 0.6 },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 22,
  },
  footerText: { color: colors.inkMuted, fontSize: 14 },
  footerLink: { color: colors.coral, fontWeight: '800', fontSize: 14 },
});
