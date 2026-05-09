import { DEAL_STAGE_LABELS } from "@dealflow/shared";
import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { PreviewUserChip } from "@/components/preview-user-chip";

const P = { teal: "#0F766E", tealLight: "#CCFBF1", amber: "#D97706" };

export default function CaptureScreen() {
  const [dealId, setDealId] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const offline = isOfflineDemo();
  const insets = useSafeAreaInsets();

  async function save() {
    if (offline) {
      Alert.alert("Preview", "Notes are saved in workspace preview mode for walkthroughs.");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) { Alert.alert("Unavailable", "Configure Supabase in .env."); return; }
    if (!dealId.trim() || !note.trim()) { Alert.alert("Missing fields", "Paste a deal ID and your note text."); return; }
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(false); Alert.alert("Sign in required", "Use Settings or Login to sign in."); return; }
    const { data: deal, error: dErr } = await supabase
      .from("deals").select("id, workspace_id").eq("id", dealId.trim()).maybeSingle();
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
    if (error) { setBusy(false); Alert.alert("Could not save", error.message); return; }
    await supabase.from("deals").update({ last_activity_at: new Date().toISOString() }).eq("id", deal.id);
    setBusy(false);
    setNote("");
    Alert.alert("Saved", "Note added to the deal timeline.");
  }

  return (
    <KeyboardAvoidingView
      style={styles.kav}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, { paddingTop: 20 + insets.top }]} keyboardShouldPersistTaps="handled">
        <PreviewUserChip />
        {/* Header */}
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Ionicons name="flash" size={26} color="#fff" />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>Quick capture</Text>
            <Text style={styles.heroSub}>Drop a note directly onto a deal</Text>
          </View>
        </View>

        {/* Pipeline hint */}
        <View style={styles.hintCard}>
          <Ionicons name="information-circle-outline" size={14} color={P.amber} />
          <Text style={styles.hintText}>
            Full pipeline: {DEAL_STAGE_LABELS.lead} → {DEAL_STAGE_LABELS.won}. AI tools live on the deal screen.
          </Text>
        </View>

        {/* Deal ID */}
        <Text style={styles.fieldLabel}>Deal ID</Text>
        <TextInput
          value={dealId}
          onChangeText={setDealId}
          placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
          autoCapitalize="none"
          placeholderTextColor={colors.muted}
          style={styles.input}
        />

        {/* Note */}
        <Text style={styles.fieldLabel}>Note</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Key outcomes, risks, next step…"
          placeholderTextColor={colors.muted}
          multiline
          style={[styles.input, styles.noteInput]}
          textAlignVertical="top"
        />

        {/* Word count hint */}
        {note.length > 0 && (
          <Text style={styles.wordCount}>{note.trim().split(/\s+/).filter(Boolean).length} words</Text>
        )}

        {/* Save button */}
        <Pressable
          style={[styles.saveBtn, busy && styles.saveBtnBusy]}
          onPress={() => void save()}
          disabled={busy}
        >
          <Ionicons name={busy ? "hourglass-outline" : "checkmark-circle"} size={20} color="#fff" />
          <Text style={styles.saveBtnText}>{busy ? "Saving…" : "Save to timeline"}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  kav: { flex: 1, backgroundColor: "#F4F4F5" },
  scroll: { flex: 1 },
  pad: { padding: 20, paddingBottom: 40 },

  hero: {
    backgroundColor: P.teal,
    borderRadius: 22,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 14,
    shadowColor: P.teal,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
  },
  heroIcon: {
    width: 50,
    height: 50,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  heroText: { flex: 1 },
  heroTitle: { fontSize: 22, fontWeight: "800", color: "#fff", letterSpacing: -0.5 },
  heroSub: { fontSize: 13, color: "rgba(255,255,255,0.65)", marginTop: 2, fontWeight: "500" },

  hintCard: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    backgroundColor: "#FEF3C7",
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  hintText: { flex: 1, fontSize: 12, color: "#92400E", lineHeight: 18, fontWeight: "500" },

  fieldLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.7,
    color: colors.muted,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    backgroundColor: "#fff",
    fontSize: 15,
    color: colors.ink,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  noteInput: { minHeight: 160 },
  wordCount: {
    fontSize: 12,
    color: colors.muted,
    fontWeight: "500",
    textAlign: "right",
    marginTop: -10,
    marginBottom: 16,
  },

  saveBtn: {
    backgroundColor: P.teal,
    borderRadius: 16,
    paddingVertical: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: P.teal,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
  },
  saveBtnBusy: { opacity: 0.65 },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
