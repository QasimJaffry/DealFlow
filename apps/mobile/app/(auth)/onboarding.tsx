import { colors } from "@dealflow/ui";
import { Redirect, useRouter } from "expo-router";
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

function slugify(name: string) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "workspace"}-${suffix}`;
}

export default function OnboardingScreen() {
  const router = useRouter();
  const { demoMode } = useAuth();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const supabase = getSupabase();

  if (demoMode) {
    return <Redirect href="/(app)/(tabs)/dashboard" />;
  }

  async function submit() {
    if (name.trim().length < 2) {
      Alert.alert("Name", "Use at least 2 characters.");
      return;
    }
    if (!supabase) {
      Alert.alert("Error", "Supabase not configured.");
      return;
    }
    setBusy(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/(auth)/login");
        return;
      }
      const slug = slugify(name);
      const { data: ws, error: wsError } = await supabase
        .from("workspaces")
        .insert({
          name: name.trim(),
          slug,
          owner_id: user.id,
        })
        .select("id")
        .single();
      if (wsError || !ws) {
        Alert.alert("Workspace", wsError?.message ?? "Could not create.");
        return;
      }
      const { error: memError } = await supabase
        .from("workspace_members")
        .insert({
          workspace_id: ws.id,
          user_id: user.id,
          role: "owner",
        });
      if (memError) {
        Alert.alert("Workspace", memError.message);
        return;
      }
      await supabase
        .from("profiles")
        .update({ workspace_id: ws.id })
        .eq("id", user.id);
      router.replace("/(app)/(tabs)/dashboard");
    } finally {
      setBusy(false);
    }
  }

  if (!supabase && !isOfflineDemo()) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Workspace setup requires Supabase.</Text>
      </View>
    );
  }

  if (!supabase) {
    return (
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.title}>Workspace</Text>
        <Text style={styles.muted}>
          Demo mode — explore the app from the dashboard.
        </Text>
        <Pressable
          style={styles.primaryBtn}
          onPress={() => router.replace("/(app)/(tabs)/dashboard")}
        >
          <Text style={styles.primaryTxt}>Go to dashboard</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.pad}>
      <Text style={styles.title}>Name your workspace</Text>
      <Text style={styles.muted}>
        This groups your deals, clients, and tasks.
      </Text>
      <TextInput
        style={styles.input}
        placeholder="Acme Co"
        placeholderTextColor={colors.muted}
        value={name}
        onChangeText={setName}
      />
      <Pressable
        style={[styles.primaryBtn, busy && { opacity: 0.6 }]}
        onPress={() => void submit()}
        disabled={busy}
      >
        <Text style={styles.primaryTxt}>Continue</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", padding: 24 },
  pad: { padding: 24, paddingTop: 48, backgroundColor: colors.background, flexGrow: 1 },
  title: { fontSize: 22, fontWeight: "600", color: colors.ink, marginBottom: 8 },
  muted: { color: colors.muted, marginBottom: 16, lineHeight: 22 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
    marginBottom: 16,
  },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryTxt: { color: "#fff", fontWeight: "600", fontSize: 16 },
});
