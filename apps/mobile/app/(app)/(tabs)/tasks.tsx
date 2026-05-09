import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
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
import { PreviewUserChip } from "@/components/preview-user-chip";

type TaskRow = {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_at: string | null;
  deal_id: string | null;
  dealTitle?: string | null;
};

const STATUS_META: Record<string, { bg: string; text: string; label: string; dot: string }> = {
  todo:        { bg: "#F1F5F9", text: "#64748B", label: "To do",       dot: "#94A3B8" },
  in_progress: { bg: "#DBEAFE", text: "#1D4ED8", label: "In progress", dot: "#2563EB" },
  done:        { bg: "#DCFCE7", text: "#15803D", label: "Done",        dot: "#16A34A" },
  cancelled:   { bg: "#F1F5F9", text: "#9CA3AF", label: "Cancelled",   dot: "#D1D5DB" },
};

const PRIORITY_META: Record<string, { color: string; icon: string }> = {
  high:   { color: "#DC2626", icon: "arrow-up-circle" },
  medium: { color: "#D97706", icon: "remove-circle" },
  low:    { color: "#64748B", icon: "arrow-down-circle" },
};

function isOverdue(t: TaskRow) {
  return (
    t.due_at !== null &&
    new Date(t.due_at) < new Date() &&
    t.status !== "done" &&
    t.status !== "cancelled"
  );
}

export default function TasksScreen() {
  const supabase = getSupabase();
  const offline = isOfflineDemo();
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    if (offline) {
      setTasks((prev) =>
        prev.length
          ? prev
          : (demoTasks.map((t) => ({ ...t, dealTitle: demoDealTitle(t.deal_id) })) as TaskRow[]),
      );
      setLoading(false);
      return;
    }
    if (!supabase) { setLoading(false); return; }
    const ws = await getWorkspaceId(supabase);
    if (!ws) { setTasks([]); setLoading(false); return; }
    const { data } = await supabase
      .from("tasks")
      .select("id, title, status, priority, due_at, deal_id")
      .eq("workspace_id", ws)
      .order("due_at", { ascending: true, nullsFirst: false });
    const rows = (data ?? []) as TaskRow[];
    const dealIds = [...new Set(rows.map((r) => r.deal_id).filter(Boolean))] as string[];
    let dealTitles: Record<string, string> = {};
    if (dealIds.length) {
      const { data: deals } = await supabase.from("deals").select("id, title").in("id", dealIds);
      dealTitles = Object.fromEntries((deals ?? []).map((d) => [d.id as string, d.title as string]));
    }
    setTasks(rows.map((r) => ({ ...r, dealTitle: r.deal_id ? dealTitles[r.deal_id] ?? null : null })));
    setLoading(false);
  }, [offline, supabase]);

  useEffect(() => { void load(); }, [load]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function createTask() {
    if (!title.trim()) { Alert.alert("Title required"); return; }
    if (offline) {
      let due: string | null = null;
      if (dueAt.trim()) {
        const t = new Date(dueAt.trim());
        if (!Number.isNaN(t.getTime())) due = t.toISOString();
      }
      setTasks((prev) => [
        {
          id: `offline-task-${Date.now()}`,
          title: title.trim(),
          status: "todo",
          priority: "medium",
          due_at: due,
          deal_id: null,
          dealTitle: null,
        },
        ...prev,
      ]);
      setTitle("");
      setDueAt("");
      setFormOpen(false);
      return;
    }
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { Alert.alert("Sign in required"); return; }
    const ws = await getWorkspaceId(supabase);
    if (!ws) { Alert.alert("Workspace", "Finish onboarding first."); return; }
    let due: string | null = null;
    if (dueAt.trim()) {
      const t = new Date(dueAt.trim());
      if (!Number.isNaN(t.getTime())) due = t.toISOString();
    }
    const { error } = await supabase.from("tasks").insert({
      workspace_id: ws, deal_id: null, created_by: user.id,
      assignee_id: user.id, title: title.trim(), status: "todo",
      priority: "medium", due_at: due,
    });
    if (error) { Alert.alert("Error", error.message); return; }
    setTitle(""); setDueAt(""); setFormOpen(false);
    void load();
  }

  const overdue = tasks.filter(isOverdue);
  const active = tasks.filter((t) => !isOverdue(t) && t.status !== "done" && t.status !== "cancelled");
  const done = tasks.filter((t) => t.status === "done" || t.status === "cancelled");
  const pct = tasks.length > 0 ? Math.round((done.length / tasks.length) * 100) : 0;
  const insets = useSafeAreaInsets();

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, { paddingTop: 20 + insets.top }]}>
      <PreviewUserChip />
      {/* Header — progress bar shows completion at a glance */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerEyebrow}>WORK ITEMS</Text>
            <Text style={styles.headerTitle}>Tasks</Text>
          </View>
          <View style={styles.headerActions}>
            {overdue.length > 0 && (
              <View style={styles.overdueTag}>
                <Ionicons name="warning" size={11} color="#fff" />
                <Text style={styles.overdueTagText}>{overdue.length} overdue</Text>
              </View>
            )}
            <Pressable
              style={[styles.addBtn, formOpen && styles.addBtnActive]}
              onPress={() => setFormOpen((v) => !v)}
            >
              <Ionicons name={formOpen ? "close" : "add"} size={22} color="rgba(255,255,255,0.9)" />
            </Pressable>
          </View>
        </View>
        <View style={styles.progressRow}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${pct}%` as `${number}%` }]} />
          </View>
          <Text style={styles.progressFraction}>{done.length}<Text style={styles.progressTotal}>/{tasks.length}</Text></Text>
        </View>
        <Text style={styles.progressPct}>{pct}% complete</Text>
      </View>

      {loading && <ActivityIndicator color={colors.accent} style={{ marginBottom: 16 }} />}

      {/* Create form */}
      {formOpen && (
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Premium delivery task title *"
            placeholderTextColor={colors.muted}
            value={title}
            onChangeText={setTitle}
          />
          <TextInput
            style={styles.input}
            placeholder="Due date (e.g. 2026-06-15T14:00)"
            placeholderTextColor={colors.muted}
            value={dueAt}
            onChangeText={setDueAt}
            autoCapitalize="none"
          />
          <Pressable style={styles.createBtn} onPress={() => void createTask()}>
            <Text style={styles.createBtnTxt}>Add task</Text>
          </Pressable>
        </View>
      )}

      {/* Overdue section */}
      {overdue.length > 0 && (
        <>
          <SectionHeader label="Overdue" count={overdue.length} danger />
          {overdue.map((t) => <TaskCard key={t.id} task={t} overdue />)}
        </>
      )}

      {/* Active section */}
      {active.length > 0 && (
        <>
          <SectionHeader label="Active" count={active.length} />
          {active.map((t) => <TaskCard key={t.id} task={t} />)}
        </>
      )}

      {/* Done section */}
      {done.length > 0 && (
        <>
          <SectionHeader label="Done" count={done.length} muted />
          {done.map((t) => <TaskCard key={t.id} task={t} />)}
        </>
      )}

      {tasks.length === 0 && !loading && (
        <View style={styles.emptyWrap}>
          <Ionicons name="checkmark-done-circle-outline" size={40} color={colors.muted + "55"} />
          <Text style={styles.emptyText}>No tasks yet</Text>
        </View>
      )}
    </ScrollView>
  );
}

function SectionHeader({ label, count, danger, muted }: {
  label: string; count: number; danger?: boolean; muted?: boolean;
}) {
  return (
    <View style={styles.sectionRow}>
      <Text style={[styles.sectionTitle, danger && { color: colors.danger }, muted && { color: colors.muted }]}>
        {label}
      </Text>
      <View style={[styles.badge, danger && styles.badgeDanger]}>
        <Text style={[styles.badgeText, danger && styles.badgeTextDanger]}>{count}</Text>
      </View>
    </View>
  );
}

function TaskCard({ task: t, overdue }: { task: TaskRow; overdue?: boolean }) {
  const sm = STATUS_META[t.status] ?? STATUS_META.todo;
  const pm = PRIORITY_META[t.priority];
  return (
    <View style={[styles.card, overdue && styles.cardOverdue]}>
      <View style={styles.cardTop}>
        <Text style={[styles.taskTitle, t.status === "done" && styles.taskDone]} numberOfLines={2}>
          {t.title}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: sm.bg }]}>
          <View style={[styles.statusDot, { backgroundColor: sm.dot }]} />
          <Text style={[styles.statusText, { color: sm.text }]}>{sm.label}</Text>
        </View>
      </View>
      <View style={styles.cardMeta}>
        {t.dealTitle && (
          <View style={styles.metaChip}>
            <Ionicons name="briefcase-outline" size={10} color={colors.muted} />
            <Text style={styles.metaChipText} numberOfLines={1}>{t.dealTitle}</Text>
          </View>
        )}
        {t.due_at && (
          <View style={[styles.metaChip, overdue && styles.metaChipOverdue]}>
            <Ionicons name="calendar-outline" size={10} color={overdue ? colors.danger : colors.muted} />
            <Text style={[styles.metaChipText, overdue && { color: colors.danger }]}>
              {new Date(t.due_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </Text>
          </View>
        )}
        {pm && (
          <View style={styles.metaChip}>
            <Ionicons name={pm.icon as any} size={10} color={pm.color} />
            <Text style={[styles.metaChipText, { color: pm.color }]}>{t.priority}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F4F4F5" },
  pad: { padding: 20, paddingBottom: 40 },

  headerCard: {
    backgroundColor: "#134E4A",
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#134E4A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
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
    color: "rgba(255,255,255,0.4)",
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -1,
    lineHeight: 36,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  overdueTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.danger,
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  overdueTagText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 16,
    marginBottom: 8,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.15)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 99,
    backgroundColor: "#14B8A6",
  },
  progressFraction: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  progressTotal: { fontSize: 13, fontWeight: "600", color: "rgba(255,255,255,0.45)" },
  progressPct: {
    fontSize: 12,
    color: "rgba(255,255,255,0.5)",
    fontWeight: "600",
  },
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
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: "#F8FAFC",
  },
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

  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: colors.ink, flex: 1 },
  badge: { backgroundColor: colors.border, borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  badgeDanger: { backgroundColor: "#FEE2E2" },
  badgeText: { fontSize: 11, fontWeight: "700", color: colors.muted },
  badgeTextDanger: { color: colors.danger },

  emptyWrap: { paddingTop: 48, alignItems: "center", gap: 10 },
  emptyText: { color: colors.muted, fontSize: 15, fontWeight: "500" },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardOverdue: {
    borderLeftWidth: 3,
    borderLeftColor: colors.danger,
    backgroundColor: "#FFFBFB",
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  taskTitle: { flex: 1, fontSize: 15, fontWeight: "600", color: colors.ink, lineHeight: 21 },
  taskDone: { color: colors.muted, textDecorationLine: "line-through" },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexShrink: 0,
  },
  statusDot: { width: 5, height: 5, borderRadius: 99 },
  statusText: { fontSize: 11, fontWeight: "700" },

  cardMeta: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F1F5F9",
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  metaChipOverdue: { backgroundColor: "#FEE2E2" },
  metaChipText: { fontSize: 11, color: colors.muted, fontWeight: "600" },
});
