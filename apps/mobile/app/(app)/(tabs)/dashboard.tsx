import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ActivityIndicator,
  Pressable,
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
import { PreviewUserChip } from "@/components/preview-user-chip";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

const P = {
  teal: "#0F766E",
  tealBright: "#14B8A6",
  tealLight: "#CCFBF1",
  purple: "#7C3AED",
  purpleLight: "#EDE9FE",
  amber: "#D97706",
  amberLight: "#FEF3C7",
  blue: "#2563EB",
  blueLight: "#DBEAFE",
  redLight: "#FEE2E2",
  dark: "#0F172A",
};

const ACTIVITY_ICONS: Record<string, IoniconName> = {
  note: "document-text-outline",
  email: "mail-outline",
  call: "call-outline",
  meeting: "people-outline",
  task: "checkmark-circle-outline",
};

function getDayGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function getDateLabel() {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function getWeekStrip() {
  const labels = ["M", "T", "W", "T", "F", "S", "S"];
  const todayIdx = (new Date().getDay() + 6) % 7;
  return labels.map((label, i) => ({ label, isToday: i === todayIdx }));
}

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
    if (!supabase) { setLoading(false); return; }
    const { data: { user } } = await supabase.auth.getUser();
    let activeDeals = 0, overdueTasks = 0, openTasks = 0, aiDraftsWeek = 0;
    let recent: { title: string; created_at: string; type: string }[] = [];
    let fullName = "";
    if (user) {
      const { data: profile } = await supabase
        .from("profiles").select("workspace_id, full_name").eq("id", user.id).maybeSingle();
      fullName = (profile?.full_name as string) ?? "";
      const ws = profile?.workspace_id as string | undefined;
      if (ws) {
        const { count } = await supabase.from("deals")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws).eq("status", "open")
          .not("stage", "eq", "won").not("stage", "eq", "lost");
        activeDeals = count ?? 0;
        const { count: oc } = await supabase.from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws).lt("due_at", new Date().toISOString())
          .neq("status", "done").neq("status", "cancelled");
        overdueTasks = oc ?? 0;
        const { count: openC } = await supabase.from("tasks")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws).in("status", ["todo", "in_progress"]);
        openTasks = openC ?? 0;
        const weekStart = new Date();
        const dow = weekStart.getDay();
        weekStart.setDate(weekStart.getDate() + (dow === 0 ? -6 : 1 - dow));
        weekStart.setHours(0, 0, 0, 0);
        const { count: aiC } = await supabase.from("ai_generations")
          .select("*", { count: "exact", head: true })
          .eq("workspace_id", ws).eq("status", "completed")
          .gte("created_at", weekStart.toISOString());
        aiDraftsWeek = aiC ?? 0;
        const { data: acts } = await supabase.from("activities")
          .select("title, type, created_at").eq("workspace_id", ws)
          .order("created_at", { ascending: false }).limit(5);
        recent = acts ?? [];
      }
    }
    setStats({ activeDeals, overdueTasks, openTasks, aiDrafts: aiDraftsWeek, greeting: fullName, recent });
    setLoading(false);
  }, [offline, supabase]);

  useEffect(() => { void load(); }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={P.tealBright} />
      </View>
    );
  }

  const insets = useSafeAreaInsets();
  const firstName = stats.greeting.split(" ")[0];

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, { paddingTop: 20 + insets.top }]}>
      <PreviewUserChip />
      {/* Hero card */}
      <View style={styles.hero}>
        <View style={styles.heroMain}>
          <View style={styles.heroContent}>
            <Text style={styles.heroGreeting}>
              {getDayGreeting()}{firstName ? `, ${firstName}` : ""}
            </Text>
            <Text style={styles.heroDate}>{getDateLabel()}</Text>
            <View style={styles.heroPill}>
              <Ionicons name="trending-up" size={11} color="#fff" />
              <Text style={styles.heroPillText}>{stats.activeDeals} active deals</Text>
            </View>
          </View>
          <View style={styles.heroDecor}>
            <Ionicons name="briefcase" size={44} color="rgba(255,255,255,0.14)" />
          </View>
        </View>
        {/* Week strip — today is highlighted */}
        <View style={styles.weekStrip}>
          {getWeekStrip().map(({ label, isToday }, i) => (
            <View key={i} style={[styles.weekDay, isToday && styles.weekDayToday]}>
              <Text style={[styles.weekDayLabel, isToday && styles.weekDayLabelToday]}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Bento stat grid */}
      <View style={styles.grid}>
        <BentoCard
          bg={P.tealLight}
          iconBg="rgba(15,118,110,0.12)"
          icon="trending-up"
          iconColor={P.teal}
          value={stats.activeDeals}
          label="Active deals"
          numColor={P.teal}
        />
        <BentoCard
          bg={stats.overdueTasks > 0 ? P.redLight : "#F1F5F9"}
          iconBg="rgba(255,255,255,0.7)"
          icon="alert-circle"
          iconColor={stats.overdueTasks > 0 ? colors.danger : colors.muted}
          value={stats.overdueTasks}
          label="Overdue"
          numColor={stats.overdueTasks > 0 ? colors.danger : colors.ink}
        />
        <BentoCard
          bg={P.blueLight}
          iconBg="rgba(255,255,255,0.7)"
          icon="list"
          iconColor={P.blue}
          value={stats.openTasks}
          label="Open tasks"
          numColor={P.blue}
        />
        <BentoCard
          bg={P.purpleLight}
          iconBg="rgba(255,255,255,0.7)"
          icon="sparkles"
          iconColor={P.purple}
          value={stats.aiDrafts}
          label="AI drafts"
          numColor={P.purple}
        />
      </View>

      {/* Quick nav */}
      <Text style={styles.navLabel}>Quick nav</Text>
      <View style={styles.navRow}>
        {(
          [
            { href: "/(app)/(tabs)/deals", icon: "briefcase" as IoniconName, label: "Deals", color: P.teal },
            { href: "/(app)/(tabs)/clients", icon: "people" as IoniconName, label: "Clients", color: P.blue },
            { href: "/(app)/(tabs)/tasks", icon: "checkmark-circle" as IoniconName, label: "Tasks", color: P.amber },
            { href: "/(app)/(tabs)/ai", icon: "sparkles" as IoniconName, label: "AI", color: P.purple },
          ] as const
        ).map(({ href, icon, label, color }) => (
          <Link key={label} href={href} asChild>
            <Pressable style={styles.navChip}>
              <View style={[styles.navChipIcon, { backgroundColor: color + "1A" }]}>
                <Ionicons name={icon} size={20} color={color} />
              </View>
              <Text style={[styles.navChipLabel, { color }]}>{label}</Text>
            </Pressable>
          </Link>
        ))}
      </View>

      {/* Recent activity */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Recent activity</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{stats.recent.length}</Text>
        </View>
      </View>
      <View style={styles.activityCard}>
        {stats.recent.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Ionicons name="time-outline" size={30} color={colors.muted + "55"} />
            <Text style={styles.emptyText}>No activity yet</Text>
          </View>
        ) : (
          stats.recent.map((r, i) => (
            <View key={`${r.title}-${i}`} style={[styles.actRow, i > 0 && styles.actBorder]}>
              <View style={styles.actIcon}>
                <Ionicons
                  name={ACTIVITY_ICONS[r.type] ?? "ellipse-outline"}
                  size={15}
                  color={P.teal}
                />
              </View>
              <View style={styles.actBody}>
                <Text style={styles.actTitle} numberOfLines={1}>
                  {r.title || r.type}
                </Text>
                <Text style={styles.actMeta}>
                  {new Date(r.created_at).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function BentoCard({
  bg, iconBg, icon, iconColor, value, label, numColor,
}: {
  bg: string; iconBg: string; icon: IoniconName;
  iconColor: string; value: number; label: string; numColor: string;
}) {
  return (
    <View style={[styles.bentoCard, { backgroundColor: bg }]}>
      <View style={[styles.bentoIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={16} color={iconColor} />
      </View>
      <Text style={[styles.bentoNum, { color: numColor }]}>{value}</Text>
      <Text style={styles.bentoLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { backgroundColor: "#F4F4F5", flex: 1 },
  pad: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },

  hero: {
    backgroundColor: P.teal,
    borderRadius: 22,
    padding: 22,
    marginBottom: 14,
    shadowColor: P.teal,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 10,
  },
  heroMain: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  heroContent: { flex: 1, gap: 4 },
  heroGreeting: { fontSize: 22, fontWeight: "800", color: "#fff", letterSpacing: -0.5 },
  heroDate: { fontSize: 13, color: "rgba(255,255,255,0.65)", fontWeight: "500" },
  heroPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    alignSelf: "flex-start",
    marginTop: 10,
  },
  heroPillText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  heroDecor: { marginLeft: 8, marginTop: 4 },
  weekStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.15)",
  },
  weekDay: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 10,
  },
  weekDayToday: { backgroundColor: "rgba(255,255,255,0.2)" },
  weekDayLabel: { fontSize: 12, fontWeight: "600", color: "rgba(255,255,255,0.4)" },
  weekDayLabelToday: { color: "#fff", fontWeight: "800" },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  bentoCard: {
    width: "47.5%",
    borderRadius: 18,
    padding: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  bentoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  bentoNum: {
    fontSize: 34,
    fontWeight: "800",
    letterSpacing: -1,
    lineHeight: 38,
  },
  bentoLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.muted,
  },

  navLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.9,
    color: colors.muted,
    marginBottom: 10,
  },
  navRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  navChip: {
    flex: 1,
    alignItems: "center",
    gap: 7,
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  navChipIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  navChipLabel: { fontSize: 11, fontWeight: "700" },

  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.3,
    flex: 1,
  },
  countBadge: {
    backgroundColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  countText: { fontSize: 11, fontWeight: "700", color: colors.muted },

  activityCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  emptyWrap: { padding: 36, alignItems: "center", gap: 8 },
  emptyText: { color: colors.muted, fontSize: 14, fontWeight: "500" },
  actRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  actBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  actIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: P.tealLight,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  actBody: { flex: 1, minWidth: 0 },
  actTitle: { fontSize: 14, fontWeight: "600", color: colors.ink },
  actMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
});
