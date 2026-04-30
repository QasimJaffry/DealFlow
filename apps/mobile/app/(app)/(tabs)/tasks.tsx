import { colors } from "@dealflow/ui";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { demoDealTitle, demoTasks } from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";

type TaskRow = {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_at: string | null;
  deal_id: string | null;
  dealTitle?: string | null;
};

function isOverdue(t: TaskRow) {
  return (
    t.due_at !== null &&
    new Date(t.due_at) < new Date() &&
    t.status !== "done" &&
    t.status !== "cancelled"
  );
}

const STATUS_COLORS: Record<string, string> = {
  done: colors.success,
  in_progress: colors.supportBlue,
  cancelled: colors.muted,
  todo: colors.muted,
};

export default function TasksScreen() {
  const supabase = getSupabase();
  const offline = isOfflineDemo();
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");

  const load = useCallback(async () => {
    if (offline) {
      setTasks(
        demoTasks.map((t) => ({
          ...t,
          dealTitle: demoDealTitle(t.deal_id),
        })) as TaskRow[],
      );
      setLoading(false);
      return;
    }
    if (!supabase) {
      setLoading(false);
      return;
    }
    const ws = await getWorkspaceId(supabase);
    if (!ws) {
      setTasks([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("tasks")
      .select("id, title, status, priority, due_at, deal_id")
      .eq("workspace_id", ws)
      .order("due_at", { ascending: true, nullsFirst: false });
    const rows = (data ?? []) as TaskRow[];
    const dealIds = [
      ...new Set(rows.map((r) => r.deal_id).filter(Boolean)),
    ] as string[];
    let dealTitles: Record<string, string> = {};
    if (dealIds.length) {
      const { data: deals } = await supabase
        .from("deals")
        .select("id, title")
        .in("id", dealIds);
      dealTitles = Object.fromEntries(
        (deals ?? []).map((d) => [d.id as string, d.title as string]),
      );
    }
    setTasks(
      rows.map((r) => ({
        ...r,
        dealTitle: r.deal_id ? dealTitles[r.deal_id] ?? null : null,
      })),
    );
    setLoading(false);
  }, [offline, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function createTask() {
    if (!title.trim()) {
      Alert.alert("Title required");
      return;
    }
    if (offline) {
      Alert.alert("Demo", "Tasks are read-only in demo mode.");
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
    let due: string | null = null;
    if (dueAt.trim()) {
      const t = new Date(dueAt.trim());
      if (!Number.isNaN(t.getTime())) due = t.toISOString();
    }
    const { error } = await supabase.from("tasks").insert({
      workspace_id: ws,
      deal_id: null,
      created_by: user.id,
      assignee_id: user.id,
      title: title.trim(),
      status: "todo",
      priority: "medium",
      due_at: due,
    });
    if (error) {
      Alert.alert("Error", error.message);
      return;
    }
    setTitle("");
    setDueAt("");
    void load();
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
      <View style={styles.hero}>
        <Text style={styles.h1}>Tasks</Text>
        <Text style={styles.sub}>Work items across deals — same data as web.</Text>
      </View>
      {loading && <ActivityIndicator color={colors.accent} style={{ marginTop: 16 }} />}

      {!offline && (
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Task title *"
            placeholderTextColor={colors.muted}
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={styles.input}
            placeholder="Due date (e.g. 2026-04-15T14:00)"
            placeholderTextColor={colors.muted}
            value={dueAt}
            onChangeText={setDueAt}
            autoCapitalize="none"
          />
          <Pressable style={styles.btn} onPress={() => void createTask()}>
            <Text style={styles.btnTxt}>Add task</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>All tasks</Text>
        <Text style={styles.listMeta}>{tasks.length}</Text>
      </View>

      {tasks.length === 0 && !loading && (
        <Text style={styles.empty}>No tasks yet.</Text>
      )}
      {tasks.map((t) => (
        <View
          key={t.id}
          style={[styles.card, isOverdue(t) && styles.cardOverdue]}
        >
          <View style={styles.cardTop}>
            <Text style={styles.taskTitle} numberOfLines={2}>{t.title}</Text>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: STATUS_COLORS[t.status] ?? colors.muted },
              ]}
            />
          </View>
          {t.dealTitle ? (
            <Text style={styles.meta}>Deal · {t.dealTitle}</Text>
          ) : null}
          <View style={styles.metaRow}>
            <Text
              style={[
                styles.statusLabel,
                { color: STATUS_COLORS[t.status] ?? colors.muted },
              ]}
            >
              {t.status.replace("_", " ")}
            </Text>
            {t.due_at && (
              <Text
                style={[styles.meta, isOverdue(t) && { color: colors.danger }]}
              >
                Due {new Date(t.due_at).toLocaleDateString()}
              </Text>
            )}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  pad: { padding: 20, paddingBottom: 40 },
  hero: { marginBottom: 2 },
  h1: { fontSize: 26, fontWeight: "700", color: colors.ink, letterSpacing: -0.5 },
  sub: { marginTop: 6, color: colors.muted, marginBottom: 16, fontSize: 15 },
  form: {
    gap: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: colors.surface,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: colors.ink,
  },
  btn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
  },
  btnTxt: { color: "#fff", fontWeight: "700", fontSize: 15 },
  listHeader: {
    marginTop: 2,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  listTitle: { fontSize: 16, fontWeight: "700", color: colors.ink, letterSpacing: -0.2 },
  listMeta: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  empty: { color: colors.muted, textAlign: "center", padding: 16 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    padding: 14,
    marginBottom: 10,
    gap: 4,
  },
  cardOverdue: { borderLeftColor: colors.danger },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  taskTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
    lineHeight: 21,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 7,
    flexShrink: 0,
    opacity: 0.6,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
  },
  statusLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    color: colors.muted,
  },
  meta: { fontSize: 13, color: colors.muted },
});
