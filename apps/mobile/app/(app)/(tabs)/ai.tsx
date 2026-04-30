import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  demoActiveDealsCount,
  demoAiDraftsThisWeek,
  demoClientsCount,
} from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

function StatCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: number | string;
  icon: IoniconName;
  accent?: boolean;
}) {
  return (
    <View style={styles.stat}>
      <View style={styles.statHeader}>
        <Text style={styles.statLabel}>{label}</Text>
        <Ionicons
          name={icon}
          size={13}
          color={colors.muted + "66"}
        />
      </View>
      <Text
        style={[
          styles.statVal,
          accent && { color: colors.accent },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

export default function AiScreen() {
  const fixture = isOfflineDemo();

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
      <View style={styles.hero}>
        <Text style={styles.h1}>AI workspace</Text>
        <Text style={styles.sub}>Summaries, action extraction, follow-up drafts, and audio transcription run on the web server. Open a deal to use AI tools.</Text>
      </View>

      <View style={styles.jumpWrap}>
        <Text style={styles.jumpLabel}>Shortcuts</Text>
        <View style={styles.jumpRow}>
          <Link href="/(app)/(tabs)/deals" style={styles.chip}>Deals</Link>
          <Link href="/(app)/(tabs)/tasks" style={styles.chip}>Tasks</Link>
          <Link href="/(app)/(tabs)/clients" style={styles.chip}>Clients</Link>
        </View>
      </View>

      {fixture && (
        <View style={styles.stats}>
          <StatCard
            label="Active deals"
            value={demoActiveDealsCount()}
            icon="trending-up-outline"
          />
          <StatCard
            label="Clients"
            value={demoClientsCount()}
            icon="people-outline"
          />
          <StatCard
            label="AI drafts (week)"
            value={demoAiDraftsThisWeek()}
            icon="sparkles-outline"
            accent
          />
        </View>
      )}

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Ionicons name="sparkles-outline" size={14} color={colors.accent} />
          <Text style={styles.cardTitle}>Where to use AI</Text>
        </View>
        <Text style={styles.bullet}>Open any deal, add a note, then run summary, extract actions, or draft a follow-up. Results stay on the deal timeline.</Text>
        <Text style={styles.bullet}>
          AI never auto-sends email or changes deal fields without your action.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  pad: { padding: 20, paddingBottom: 40 },
  hero: { marginBottom: 2 },
  h1: { fontSize: 26, fontWeight: "700", color: colors.ink, letterSpacing: -0.5 },
  sub: {
    marginTop: 8,
    color: colors.muted,
    lineHeight: 22,
    fontSize: 15,
    marginBottom: 4,
  },
  jumpWrap: {
    marginTop: 16,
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
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 20,
  },
  stat: {
    minWidth: "28%",
    flexGrow: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    borderRadius: 12,
    padding: 14,
  },
  statHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statLabel: {
    flex: 1,
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: colors.muted,
  },
  statVal: {
    marginTop: 10,
    fontSize: 26,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.5,
  },
  card: {
    marginTop: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    padding: 14,
    paddingHorizontal: 16,
  },
  cardTitle: { fontWeight: "700", color: colors.ink, fontSize: 14 },
  bullet: {
    color: colors.muted,
    lineHeight: 22,
    marginBottom: 4,
    fontSize: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
