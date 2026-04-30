import { DEAL_STAGE_LABELS } from "@dealflow/shared";
import { colors } from "@dealflow/ui";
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

import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";

export default function CaptureScreen() {
  const [dealId, setDealId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const offline = isOfflineDemo();

  async function save() {
    if (offline) {
      Alert.alert("Demo", "Connect Supabase to save notes to a deal.");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      Alert.alert("Unavailable", "Configure Supabase in .env.");
      return;
    }
    if (!dealId.trim() || !note.trim()) {
      Alert.alert("Missing fields", "Paste a deal ID and your note text.");
      return;
    }
    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      Alert.alert("Sign in required", "Use Settings or Login to sign in.");
      return;
    }
    const { data: deal, error: dErr } = await supabase
      .from("deals")
      .select("id, workspace_id")
      .eq("id", dealId.trim())
      .maybeSingle();
    if (dErr || !deal) {
      setBusy(false);
      Alert.alert("Deal not found", "Open Deals and pick a deal, or paste its UUID.");
      return;
    }
    const { error } = await supabase.from("activities").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      actor_id: user.id,
      type: "note",
      title: "Mobile quick capture",
      body: note.trim(),
      metadata: { source: "mobile_quick" },
    });
    if (error) {
      setBusy(false);
      Alert.alert("Could not save", error.message);
      return;
    }
    await supabase
      .from("deals")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", deal.id);
    setBusy(false);
    setNote("");
    Alert.alert("Saved", "Note added to the deal timeline.");
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Quick capture</Text>
      <Text style={styles.sub}>
        Paste a deal ID (from the deal detail URL). Full pipeline and AI run on
        the deal screen — {DEAL_STAGE_LABELS.lead} … {DEAL_STAGE_LABELS.won}.
      </Text>
      <Text style={styles.label}>Deal ID</Text>
      <TextInput
        value={dealId}
        onChangeText={setDealId}
        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        autoCapitalize="none"
        placeholderTextColor={colors.muted}
        style={styles.input}
      />
      <Text style={styles.label}>Note</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Key outcomes, risks, next step…"
        placeholderTextColor={colors.muted}
        multiline
        style={[styles.input, styles.multiline]}
      />
      <Pressable
        style={[styles.button, busy && styles.disabled]}
        onPress={() => void save()}
        accessibilityRole="button"
        disabled={busy}
      >
        <Text style={styles.buttonText}>{busy ? "Saving…" : "Save to timeline"}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: colors.background,
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    color: colors.ink,
  },
  sub: {
    fontSize: 14,
    color: colors.muted,
    lineHeight: 20,
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.surface,
    fontSize: 16,
    color: colors.ink,
  },
  multiline: {
    minHeight: 140,
    textAlignVertical: "top",
  },
  button: {
    marginTop: 16,
    alignSelf: "flex-start",
    backgroundColor: colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 12,
  },
  buttonText: {
    color: colors.surface,
    fontWeight: "600",
    fontSize: 16,
  },
  disabled: { opacity: 0.6 },
});
