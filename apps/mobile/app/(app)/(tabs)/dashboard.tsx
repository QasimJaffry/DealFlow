import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  demoAiDraftsThisWeek,
  demoActiveDealsCount,
  demoOpenTasksCount,
  demoOverdueTasksCount,
  demoRecentActivity,
} from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

export default function DashboardScreen() {
  const supabase = getSupabase();
  const offline = isOfflineDemo();
  const [loading, setLoading] = useState(!offline);
  const [stats, setStats] = useState({
    activeDeals: 0,
    overdueTasks: 0,
    openTasks: 0,
    aiDrafts: 0,
    greeting: "",
    recent: [] as { title: string; created_at: string; type: string }[],
  });

  const load = useCallback(async () => {
    if (offline) {
      setStats({
        activeDeals: demoActiveDealsCount(),
        overdueTasks: demoOverdueTasksCount(),
        openTasks: demoOpenTasksCount(),
        aiDrafts: demoAiDraftsThisWeek(),
        greeting: "",
        recent: demoRecentActivity.map((r) => ({
          title: r.title,
          created_at: r.created_at,
          type: r.type,
        })),
      });
      setLoading(false);
      return;
    }
    if (!supabase) {
      setLoading(false);
      return;
    }
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const wsId = await getWorkspaceId(supabase);
    let activeDeals = 0;
    let overdueTasks = 0;
    let openTasks = 0;
    let aiDraftsWeek = 0;
    let recent: { title: string; created_at: string; type: string }[] = [];
    let fullName = "";
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("workspace_id, full_name")
        .eq("id", user.id)
        .maybeSingle();
      fullName = (profile?.full_name as string) ?? "";
      const ws = profile?.workspace_id as string | undefined;
      if (ws) {
        const { count } = await supabase
          .from("deals")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws)
          .eq("status", "open")
          .not("stage", "eq", "won")
          .not("stage", "eq", "lost");
        activeDeals = count ?? 0;
        const { count: oc } = await supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws)
          .lt("due_at", new Date().toISOString())
          .neq("status", "done")
          .neq("status", "cancelled");
        overdueTasks = oc ?? 0;
        const { count: openC } = await supabase
          .from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws)
          .in("status", ["todo", "in_progress"]);
        openTasks = openC ?? 0;
        const weekStart = new Date();
        const dow = weekStart.getDay();
        weekStart.setDate(weekStart.getDate() + (dow === 0 ? -6 : 1 - dow));
        weekStart.setHours(0, 0, 0, 0);
        const { count: aiC } = await supabase
          .from("ai_generations")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws)
          .eq("status", "completed")
          .gte("created_at", weekStart.toISOString());
        aiDraftsWeek = aiC ?? 0;
        const { data: acts } = await supabase
          .from("activities")
          .select("title, type, created_at")
          .eq("workspace_id", ws)
          .order("created_at", { ascending: false })
          .limit(5);
        recent = acts ?? [];
      }
    }
    setStats({
      activeDeals,
      overdueTasks,
      openTasks,
      aiDrafts: aiDraftsWeek,
      greeting: fullName ? `, ${fullName}` : "",
      recent,
    });
    setLoading(false);
  }, [offline, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
      <View style={styles.hero}>
        <Text style={styles.h1}>Dashboard</Text>
        <Text style={styles.sub}>
          Hello{stats.greeting}. Pipeline health and recent activity.
        </Text>
      </View>

      <View style={styles.grid}>
        <StatCard
          label="Active deals"
          value={String(stats.activeDeals)}
          icon="trending-up-outline"
        />
        <StatCard
          label="Overdue tasks"
          value={String(stats.overdueTasks)}
          icon="alert-circle-outline"
          danger={stats.overdueTasks > 0}
        />
        <StatCard
          label="Open tasks"
          value={String(stats.openTasks)}
          icon="list-outline"
        />
        <StatCard
          label="AI drafts (week)"
          value={String(stats.aiDrafts)}
          icon="sparkles-outline"
          accent
        />
      </View>

      <View style={styles.jumpWrap}>
        <Text style={styles.jumpLabel}>Jump to</Text>
        <View style={styles.jumpRow}>
          <Link href="/(app)/(tabs)/deals" style={styles.chip}>Deals</Link>
          <Link href="/(app)/(tabs)/clients" style={styles.chip}>Clients</Link>
          <Link href="/(app)/(tabs)/tasks" style={styles.chip}>Tasks</Link>
          <Link href="/(app)/(tabs)/ai" style={styles.chip}>AI</Link>
        </View>
      </View>

      <View style={styles.activityHeader}>
        <Text style={styles.sectionTitle}>Recent activity</Text>
        <Text style={styles.sectionMeta}>{stats.recent.length}</Text>
      </View>
      <View style={styles.card}>
        {stats.recent.length === 0 && (
          <Text style={styles.empty}>No activity yet.</Text>
        )}
        {stats.recent.map((r, i) => (
          <View
            key={`${r.title}-${i}`}
            style={[styles.row, i > 0 && styles.rowBorder]}
          >
            <Text style={styles.rowTitle}>{r.title || r.type}</Text>
            <Text style={styles.rowMeta}>
              {new Date(r.created_at).toLocaleString()}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function StatCard({
  label,
  value,
  icon,
  danger,
  accent,
}: {
  label: string;
  value: string;
  icon: IoniconName;
  danger?: boolean;
  accent?: boolean;
}) {
  const borderColor = danger ? colors.danger : colors.accent;
  return (
    <View style={[styles.stat, { borderLeftColor: borderColor }]}>
      <View style={styles.statHeader}>
        <Text style={styles.statLabel}>{label}</Text>
        <Ionicons
          name={icon}
          size={13}
          color={danger ? colors.danger + "66" : colors.muted + "66"}
        />
      </View>
      <Text
        style={[
          styles.statValue,
          danger && { color: colors.danger },
          accent && { color: colors.accent },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { backgroundColor: colors.background, flex: 1 },
  pad: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  hero: { marginBottom: 2 },
  h1: { fontSize: 26, fontWeight: "700", color: colors.ink, letterSpacing: -0.5 },
  sub: { marginTop: 6, color: colors.muted, fontSize: 15, lineHeight: 22 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 20,
  },
  stat: {
    width: "47%",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    padding: 14,
  },
  statHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 4,
  },
  statLabel: {
    flex: 1,
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: colors.muted,
  },
  statValue: {
    marginTop: 10,
    fontSize: 28,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.5,
  },
  jumpWrap: {
    marginTop: 24,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    padding: 12,
  },
  jumpLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    color: colors.muted,
  },
  jumpRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.accent,
    overflow: "hidden",
    fontSize: 14,
    fontWeight: "600",
  },
  activityHeader: {
    marginTop: 24,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: -0.3,
    color: colors.ink,
  },
  sectionMeta: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  rowTitle: { flex: 1, color: colors.ink, fontSize: 15, fontWeight: "500" },
  rowMeta: { fontSize: 12, color: colors.muted },
  empty: { padding: 20, color: colors.muted, textAlign: "center" },
});
