import { colors } from "@dealflow/ui";
import { Link, Redirect, useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAuth } from "@/lib/auth-context";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";

export default function LoginScreen() {
  const router = useRouter();
  const { session, demoMode, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

  if (demoMode) {
    return <Redirect href="/(app)/(tabs)/dashboard" />;
  }
  if (session) {
    return <Redirect href="/(app)/(tabs)/dashboard" />;
  }

  const supabase = getSupabase();

  async function onSubmit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert("Email", "Enter a valid email.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Password", "Use at least 8 characters.");
      return;
    }
    if (!supabase) {
      Alert.alert(
        "Unavailable",
        "Configure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.",
      );
      return;
    }
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await signUp(email, password, fullName);
        if (error) {
          Alert.alert("Sign up", error.message);
          return;
        }
        router.replace("/(auth)/onboarding");
        return;
      }
      const { error } = await signIn(email, password);
      if (error) {
        Alert.alert("Sign in", error.message);
        return;
      }
      router.replace("/(app)/(tabs)/dashboard");
    } finally {
      setBusy(false);
    }
  }

  if (!supabase && !isOfflineDemo()) {
    return (
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.muted}>
          Add Supabase keys in .env to sign in. For a zero-config preview, omit
          keys to use demo data on device.
        </Text>
        <Link href="/(app)/(tabs)/dashboard" asChild>
          <Pressable style={styles.primaryBtn}>
            <Text style={styles.primaryTxt}>Continue to workspace</Text>
          </Pressable>
        </Link>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.pad}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>
        {mode === "signup" ? "Create account" : "Welcome back"}
      </Text>
      {mode === "signup" && (
        <TextInput
          style={styles.input}
          placeholder="Full name"
          placeholderTextColor={colors.muted}
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
        />
      )}
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor={colors.muted}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Password (min 8)"
        placeholderTextColor={colors.muted}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <Pressable
        style={[styles.primaryBtn, busy && styles.disabled]}
        onPress={() => void onSubmit()}
        disabled={busy}
      >
        <Text style={styles.primaryTxt}>
          {mode === "signup" ? "Sign up" : "Sign in"}
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setMode(mode === "signup" ? "signin" : "signup")}
        style={styles.switch}
      >
        <Text style={styles.link}>
          {mode === "signup"
            ? "Already have an account? Sign in"
            : "Need an account? Sign up"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pad: {
    padding: 24,
    paddingTop: 48,
    backgroundColor: colors.background,
    flexGrow: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: colors.ink,
    marginBottom: 20,
  },
  muted: {
    color: colors.muted,
    marginBottom: 16,
    lineHeight: 22,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
    marginBottom: 12,
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 8,
  },
  primaryTxt: { color: "#fff", fontWeight: "600", fontSize: 16 },
  disabled: { opacity: 0.6 },
  switch: { marginTop: 20, alignItems: "center" },
  link: { color: colors.supportBlue, fontSize: 15 },
});
