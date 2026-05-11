import { colors } from "@dealflow/ui";
import { Link, Redirect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/lib/auth-context";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";

const LOGO = require("../../assets/images/icon.png");

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, demoMode, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);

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
    if (!supabase && !demoMode) {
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
        router.replace(
          demoMode ? "/(app)/(tabs)/dashboard" : "/(auth)/onboarding",
        );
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

  const topPad = Math.max(insets.top, 12) + 8;

  if (!supabase && !isOfflineDemo()) {
    return (
      <View style={[styles.screen, { paddingTop: topPad }]}>
        <StatusBar style="dark" />
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <Image source={LOGO} style={styles.logo} />
            <Text style={styles.brandName}>Dealflow AI</Text>
            <Text style={styles.heroTagline}>
              Connect Supabase to sign in, or open the workspace in preview
              mode.
            </Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome</Text>
            <Text style={styles.cardSubtitle}>
              Add keys in <Text style={styles.mono}>.env</Text> for email sign
              in. Without keys you can still explore the app.
            </Text>
            <Link href="/(app)/(tabs)/dashboard" asChild>
              <Pressable
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed && styles.primaryBtnPressed,
                ]}
                android_ripple={{ color: "rgba(255,255,255,0.2)" }}
              >
                <Text style={styles.primaryTxt}>Continue to workspace</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPad, paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <Image source={LOGO} style={styles.logo} />
          <Text style={styles.brandName}>Dealflow AI</Text>
          <Text style={styles.heroTagline}>
            Leads, deals, and follow-ups — with AI grounded in your
            conversations.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.segment}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === "signin" }}
              onPress={() => setMode("signin")}
              style={({ pressed }) => [
                styles.segmentItem,
                mode === "signin" && styles.segmentItemActive,
                pressed && mode !== "signin" && styles.segmentItemPressed,
              ]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  mode === "signin" && styles.segmentLabelActive,
                ]}
              >
                Sign in
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === "signup" }}
              onPress={() => setMode("signup")}
              style={({ pressed }) => [
                styles.segmentItem,
                mode === "signup" && styles.segmentItemActive,
                pressed && mode !== "signup" && styles.segmentItemPressed,
              ]}
            >
              <Text
                style={[
                  styles.segmentLabel,
                  mode === "signup" && styles.segmentLabelActive,
                ]}
              >
                Sign up
              </Text>
            </Pressable>
          </View>

          <Text style={styles.cardTitle}>
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </Text>
          <Text style={styles.cardSubtitle}>
            {mode === "signup"
              ? "Start your workspace — you can invite teammates later."
              : "Sign in with the email you used to register."}
          </Text>

          {mode === "signup" && (
            <View style={styles.field}>
              <Text style={styles.label}>Full name</Text>
              <TextInput
                style={styles.input}
                placeholder="Jordan Lee"
                placeholderTextColor={colors.muted}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                autoCorrect={false}
                textContentType="name"
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="you@company.com"
              placeholderTextColor={colors.muted}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              autoComplete="email"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="At least 8 characters"
              placeholderTextColor={colors.muted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType={
                mode === "signup" ? "newPassword" : "password"
              }
              autoComplete={
                mode === "signup" ? "password-new" : "password"
              }
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.primaryBtn,
              busy && styles.disabled,
              pressed && !busy && styles.primaryBtnPressed,
            ]}
            onPress={() => void onSubmit()}
            disabled={busy}
            android_ripple={{ color: "rgba(255,255,255,0.2)" }}
          >
            <Text style={styles.primaryTxt}>
              {mode === "signup" ? "Create account" : "Sign in"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
  },
  hero: {
    alignItems: "center",
    paddingBottom: 28,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 22,
  },
  brandName: {
    marginTop: 14,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: colors.accent,
  },
  heroTagline: {
    marginTop: 10,
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
    textAlign: "center",
    maxWidth: 320,
    paddingHorizontal: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.border,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.08,
        shadowRadius: 24,
      },
      android: { elevation: 6 },
      default: {},
    }),
  },
  segment: {
    flexDirection: "row",
    backgroundColor: colors.background,
    borderRadius: 14,
    padding: 4,
    marginBottom: 22,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 11,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  segmentItemActive: {
    backgroundColor: colors.surface,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 4,
      },
      android: { elevation: 2 },
      default: {},
    }),
  },
  segmentItemPressed: {
    opacity: 0.85,
  },
  segmentLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.muted,
  },
  segmentLabelActive: {
    color: colors.ink,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: colors.ink,
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    marginBottom: 22,
  },
  mono: {
    fontFamily: Platform.select({
      ios: "Menlo",
      android: "monospace",
      default: "monospace",
    }),
    fontSize: 13,
    color: colors.ink,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
    marginBottom: 8,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === "ios" ? 15 : 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    minHeight: 52,
  },
  primaryBtnPressed: {
    opacity: 0.92,
  },
  primaryTxt: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
    letterSpacing: 0.2,
  },
  disabled: { opacity: 0.55 },
});
