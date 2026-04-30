import {
  DEAL_STAGE_LABELS,
  type DealStage,
} from "@dealflow/shared";
import { colors } from "@dealflow/ui";
import { Link, useFocusEffect } from "expo-router";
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

import {
  demoClientName,
  demoDeals,
} from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";

type DealRow = {
  id: string;
  title: string;
  stage: DealStage;
  client_id: string | null;
  priority: string;
};

type ClientOpt = { id: string; name: string };

export default function DealsScreen() {
  const supabase = getSupabase();
  const offline = isOfflineDemo();
  const [deals, setDeals] = useState<DealRow[]>([]);
  const [clients, setClients] = useState<ClientOpt[]>([]);
  const [title, setTitle] = useState("");
  const [clientId, setClientId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (offline) {
      setDeals(demoDeals as DealRow[]);
      return;
    }
    if (!supabase) return;
    const ws = await getWorkspaceId(supabase);
    if (!ws) {
      setDeals([]);
      setClients([]);
      return;
    }
    const { data: d } = await supabase
      .from("deals")
      .select("id, title, stage, client_id, priority")
      .eq("workspace_id", ws)
      .order("updated_at", { ascending: false });
    setDeals((d ?? []) as DealRow[]);
    const { data: c } = await supabase
      .from("clients")
      .select("id, name")
      .eq("workspace_id", ws);
    setClients((c ?? []) as ClientOpt[]);
  }, [offline, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function createDeal() {
    if (!title.trim()) {
      Alert.alert("Title required");
      return;
    }
    if (offline) {
      Alert.alert("Demo", "Kanban is read-only in demo mode.");
      return;
    }
    if (!supabase) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert("Sign in required");
      return;
    }
    const ws = await getWorkspaceId(supabase);
    if (!ws) {
      Alert.alert("Workspace", "Finish onboarding first.");
      return;
    }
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
    if (error) {
      Alert.alert("Error", error.message);
      return;
    }
    setTitle("");
    setClientId(null);
    void load();
  }

  const stages = Object.keys(DEAL_STAGE_LABELS) as DealStage[];
  const byStage = (stage: DealStage) => deals.filter((d) => d.stage === stage);

  return (
    <ScrollView horizontal={false} style={styles.scroll}>
      <View style={styles.pad}>
        <View style={styles.hero}>
          <Text style={styles.h1}>Deals</Text>
          <Text style={styles.sub}>Kanban by stage — tap a card for detail.</Text>
        </View>

        {!offline && (
          <View style={styles.form}>
            <Text style={styles.formTitle}>New deal</Text>
            <TextInput
              style={styles.input}
              placeholder="Title *"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />
            <Text style={styles.label}>Client (optional)</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chips}
            >
              <Pressable
                style={[styles.chip, !clientId && styles.chipOn]}
                onPress={() => setClientId(null)}
              >
                <Text style={!clientId ? styles.chipTxtOn : styles.chipTxt}>
                  None
                </Text>
              </Pressable>
              {clients.map((c) => (
                <Pressable
                  key={c.id}
                  style={[
                    styles.chip,
                    clientId === c.id && styles.chipOn,
                  ]}
                  onPress={() => setClientId(c.id)}
                >
                  <Text
                    style={clientId === c.id ? styles.chipTxtOn : styles.chipTxt}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={styles.btn} onPress={() => void createDeal()}>
              <Text style={styles.btnTxt}>Create deal</Text>
            </Pressable>
          </View>
        )}

        <View style={styles.sectionRow}>
          <Text style={styles.sectionTitle}>Pipeline</Text>
          <Text style={styles.sectionMeta}>{deals.length}</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          contentContainerStyle={styles.board}
        >
          {stages.map((stage) => (
            <View key={stage} style={styles.column}>
              <Text style={styles.colTitle}>{DEAL_STAGE_LABELS[stage]}</Text>
              {byStage(stage).map((d) => {
                const clientLabel = offline
                  ? demoClientName(d.client_id)
                  : clients.find((c) => c.id === d.client_id)?.name ?? null;
                return (
                  <Link
                    key={d.id}
                    href={`/deal/${d.id}`}
                    asChild
                  >
                    <Pressable style={styles.card}>
                      <Text style={styles.cardTitle}>{d.title}</Text>
                      {!!clientLabel && (
                        <Text style={styles.cardMeta}>{clientLabel}</Text>
                      )}
                      <Text style={styles.cardMeta}>{d.priority} priority</Text>
                    </Pressable>
                  </Link>
                );
              })}
            </View>
          ))}
        </ScrollView>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  pad: { padding: 16, paddingBottom: 40 },
  hero: { marginBottom: 2 },
  h1: { fontSize: 24, fontWeight: "600", color: colors.ink },
  sub: { marginTop: 6, color: colors.muted, marginBottom: 12 },
  sectionRow: {
    marginTop: 2,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.ink, letterSpacing: -0.2 },
  sectionMeta: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  form: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: colors.surface,
    marginBottom: 16,
  },
  formTitle: { fontWeight: "600", marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 16,
    color: colors.ink,
    marginBottom: 8,
  },
  label: { fontSize: 12, color: colors.muted, marginBottom: 6 },
  chips: { flexDirection: "row", marginBottom: 10 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 8,
  },
  chipOn: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  chipTxt: { color: colors.ink, fontSize: 14 },
  chipTxtOn: { color: colors.accent, fontWeight: "600", fontSize: 14 },
  btn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnTxt: { color: "#fff", fontWeight: "600" },
  board: { paddingBottom: 24, gap: 12 },
  column: {
    width: 200,
    marginRight: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 8,
  },
  colTitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: colors.muted,
    marginBottom: 8,
  },
  card: {
    backgroundColor: colors.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    marginBottom: 8,
  },
  cardTitle: { fontWeight: "600", color: colors.ink, fontSize: 15 },
  cardMeta: { fontSize: 12, color: colors.muted, marginTop: 4 },
});
