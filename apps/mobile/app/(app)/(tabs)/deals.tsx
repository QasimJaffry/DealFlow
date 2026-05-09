import {
  DEAL_STAGE_LABELS,
  type DealStage,
} from "@dealflow/shared";
import { colors } from "@dealflow/ui";
import { Link, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { demoClientName, demoDeals } from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";
import { PreviewUserChip } from "@/components/preview-user-chip";

type DealRow = {
  id: string;
  title: string;
  stage: DealStage;
  client_id: string | null;
  priority: string;
};

type ClientOpt = { id: string; name: string };

const STAGE_META: Record<DealStage, { bg: string; border: string; text: string; dot: string }> = {
  lead:          { bg: "#EFF6FF", border: "#BFDBFE", text: "#1D4ED8", dot: "#2563EB" },
  contacted:     { bg: "#F0FDF4", border: "#BBF7D0", text: "#15803D", dot: "#16A34A" },
  proposal_sent: { bg: "#FFFBEB", border: "#FDE68A", text: "#B45309", dot: "#D97706" },
  negotiation:   { bg: "#FFF7ED", border: "#FED7AA", text: "#C2410C", dot: "#EA580C" },
  won:           { bg: "#F0FDF4", border: "#BBF7D0", text: "#15803D", dot: "#16A34A" },
  lost:          { bg: "#F9FAFB", border: "#E5E7EB", text: "#6B7280", dot: "#9CA3AF" },
};

const PRIORITY_DOT: Record<string, string> = {
  high: "#DC2626",
  medium: "#D97706",
  low: "#64748B",
};

export default function DealsScreen() {
  const supabase = getSupabase();
  const offline = isOfflineDemo();
  const [deals, setDeals] = useState<DealRow[]>([]);
  const [clients, setClients] = useState<ClientOpt[]>([]);
  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const insets = useSafeAreaInsets();

  const load = useCallback(async () => {
    if (offline) {
      setDeals((prev) => (prev.length ? prev : (demoDeals as DealRow[])));
      return;
    }
    if (!supabase) return;
    const ws = await getWorkspaceId(supabase);
    if (!ws) { setDeals([]); setClients([]); return; }
    const { data: d } = await supabase
      .from("deals").select("id, title, stage, client_id, priority")
      .eq("workspace_id", ws).order("updated_at", { ascending: false });
    setDeals((d ?? []) as DealRow[]);
    const { data: c } = await supabase
      .from("clients").select("id, name").eq("workspace_id", ws);
    setClients((c ?? []) as ClientOpt[]);
  }, [offline, supabase]);

  useEffect(() => { void load(); }, [load]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function createDeal() {
    if (!title.trim()) { Alert.alert("Title required"); return; }
    if (offline) {
      setDeals((prev) => [
        {
          id: `offline-deal-${Date.now()}`,
          title: title.trim(),
          stage: "lead",
          client_id: clientId,
          priority: "medium",
        },
        ...prev,
      ]);
      setTitle("");
      setClientId(null);
      setFormOpen(false);
      return;
    }
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { Alert.alert("Sign in required"); return; }
    const ws = await getWorkspaceId(supabase);
    if (!ws) { Alert.alert("Workspace", "Finish onboarding first."); return; }
    const { error } = await supabase.from("deals").insert({
      workspace_id: ws,
      client_id: clientId,
      owner_id: user.id,
      title: title.trim(),
      stage: "lead",
      status: "open",
      priority: "medium",
      last_activity_at: new Date().toISOString(),
    });
    if (error) { Alert.alert("Error", error.message); return; }
    setTitle("");
    setClientId(null);
    setFormOpen(false);
    void load();
  }

  const stages = Object.keys(DEAL_STAGE_LABELS) as DealStage[];
  const byStage = (stage: DealStage) => deals.filter((d) => d.stage === stage);

  return (
    <ScrollView horizontal={false} style={styles.scroll}>
      <View style={[styles.pad, { paddingTop: 20 + insets.top }]}>
        <PreviewUserChip />
        {/* Header — dark command bar with live stage counts */}
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerEyebrow}>YOUR PIPELINE</Text>
              <Text style={styles.headerTitle}>Pipeline</Text>
            </View>
            <Pressable
              style={[styles.addBtn, formOpen && styles.addBtnActive]}
              onPress={() => setFormOpen((v) => !v)}
            >
              <Ionicons name={formOpen ? "close" : "add"} size={22} color="rgba(255,255,255,0.9)" />
            </Pressable>
          </View>
          <Text style={styles.headerSub}>
            {deals.length} deal{deals.length !== 1 ? "s" : ""} · {stages.length} stages
          </Text>
          <View style={styles.stageStrip}>
            {stages.map((stage) => {
              const m = STAGE_META[stage];
              const count = byStage(stage).length;
              return (
                <View key={stage} style={[styles.stagePill, { borderColor: m.dot + "44" }]}>
                  <View style={[styles.stageDot, { backgroundColor: m.dot }]} />
                  <Text style={[styles.stagePillLabel, { color: "rgba(255,255,255,0.5)" }]}>
                    {DEAL_STAGE_LABELS[stage].slice(0, 3).toUpperCase()}
                  </Text>
                  <Text style={[styles.stagePillCount, { color: m.dot }]}>{count}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Create form */}
        {formOpen && (
          <View style={styles.form}>
            <Text style={styles.formTitle}>New deal</Text>
            <TextInput
              style={styles.input}
              placeholder="Premium service deal title *"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />
            <Text style={styles.inputLabel}>Client (optional)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chipRow}>
                <Pressable
                  style={[styles.chip, !clientId && styles.chipOn]}
                  onPress={() => setClientId(null)}
                >
                  <Text style={!clientId ? styles.chipTxtOn : styles.chipTxt}>None</Text>
                </Pressable>
                {clients.map((c) => (
                  <Pressable
                    key={c.id}
                    style={[styles.chip, clientId === c.id && styles.chipOn]}
                    onPress={() => setClientId(c.id)}
                  >
                    <Text style={clientId === c.id ? styles.chipTxtOn : styles.chipTxt}>
                      {c.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <Pressable style={styles.createBtn} onPress={() => void createDeal()}>
              <Text style={styles.createBtnTxt}>Create deal</Text>
            </Pressable>
          </View>
        )}

        {/* Kanban board */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.board}
        >
          {stages.map((stage) => {
            const meta = STAGE_META[stage];
            const cards = byStage(stage);
            return (
              <View key={stage} style={styles.column}>
                <View style={[styles.colHeader, { backgroundColor: meta.bg, borderColor: meta.border }]}>
                  <View style={[styles.colDot, { backgroundColor: meta.dot }]} />
                  <Text style={[styles.colTitle, { color: meta.text }]}>
                    {DEAL_STAGE_LABELS[stage]}
                  </Text>
                  <View style={[styles.colCount, { backgroundColor: meta.dot + "22" }]}>
                    <Text style={[styles.colCountTxt, { color: meta.dot }]}>{cards.length}</Text>
                  </View>
                </View>
                {cards.length === 0 ? (
                  <View style={styles.emptyCol}>
                    <Text style={styles.emptyColTxt}>Empty</Text>
                  </View>
                ) : (
                  cards.map((d) => {
                    const clientLabel = offline
                      ? demoClientName(d.client_id)
                      : clients.find((c) => c.id === d.client_id)?.name ?? null;
                    return (
                      <Link key={d.id} href={`/deal/${d.id}`} asChild>
                        <Pressable style={styles.dealCard}>
                          <Text style={styles.dealTitle} numberOfLines={2}>{d.title}</Text>
                          {!!clientLabel && (
                            <View style={styles.dealClient}>
                              <Ionicons name="person-outline" size={11} color={colors.muted} />
                              <Text style={styles.dealMeta}>{clientLabel}</Text>
                            </View>
                          )}
                          <View style={styles.dealFooter}>
                            <View style={[styles.priorityDot, { backgroundColor: PRIORITY_DOT[d.priority] ?? "#94A3B8" }]} />
                            <Text style={styles.dealMeta}>{d.priority}</Text>
                          </View>
                        </Pressable>
                      </Link>
                    );
                  })
                )}
              </View>
            );
          })}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F4F4F5" },
  pad: { padding: 20, paddingBottom: 40 },

  headerCard: {
    backgroundColor: "#0F172A",
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 12,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    color: "rgba(255,255,255,0.35)",
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -1,
    lineHeight: 36,
  },
  headerSub: {
    fontSize: 13,
    color: "rgba(255,255,255,0.4)",
    fontWeight: "500",
    marginBottom: 16,
    marginTop: 2,
  },
  stageStrip: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
  },
  stagePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 5,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
  stageDot: { width: 6, height: 6, borderRadius: 99 },
  stagePillLabel: { fontSize: 9, fontWeight: "700", letterSpacing: 0.5 },
  stagePillCount: { fontSize: 13, fontWeight: "800" },
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.1)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  addBtnActive: { backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)" },

  form: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  formTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: "#F8FAFC",
  },
  inputLabel: { fontSize: 12, fontWeight: "600", color: colors.muted },
  chipRow: { flexDirection: "row", gap: 8, paddingBottom: 4 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: "#F8FAFC",
  },
  chipOn: { backgroundColor: "#E0F2F1", borderColor: colors.accent },
  chipTxt: { color: colors.ink, fontSize: 14, fontWeight: "500" },
  chipTxtOn: { color: colors.accent, fontWeight: "700", fontSize: 14 },
  createBtn: {
    backgroundColor: colors.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  createBtnTxt: { color: "#fff", fontWeight: "700", fontSize: 15 },

  board: { gap: 10, paddingRight: 4, paddingBottom: 8 },
  column: { width: 190, gap: 8 },

  colHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  colDot: { width: 7, height: 7, borderRadius: 99 },
  colTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  colCount: {
    borderRadius: 99,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  colCountTxt: { fontSize: 11, fontWeight: "700" },

  emptyCol: {
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: "dashed",
    padding: 16,
    alignItems: "center",
  } as any,
  emptyColTxt: { fontSize: 12, color: colors.muted, fontWeight: "500" },

  dealCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  dealTitle: { fontSize: 14, fontWeight: "700", color: colors.ink, lineHeight: 19 },
  dealClient: { flexDirection: "row", alignItems: "center", gap: 4 },
  dealFooter: { flexDirection: "row", alignItems: "center", gap: 5 },
  priorityDot: { width: 6, height: 6, borderRadius: 99 },
  dealMeta: { fontSize: 11, color: colors.muted, fontWeight: "500" },
});
