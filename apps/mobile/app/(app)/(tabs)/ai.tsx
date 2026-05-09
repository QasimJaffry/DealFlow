import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  demoActiveDealsCount,
  demoAiDraftsThisWeek,
  demoClientsCount,
} from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { PreviewUserChip } from "@/components/preview-user-chip";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

const P = {
  purple: "#7C3AED",
  purpleDeep: "#5B21B6",
  purpleLight: "#EDE9FE",
  teal: "#0F766E",
  tealLight: "#CCFBF1",
  blue: "#2563EB",
  blueLight: "#DBEAFE",
  amber: "#D97706",
  amberLight: "#FEF3C7",
};

const FEATURES: {
  icon: IoniconName;
  title: string;
  desc: string;
  bg: string;
  iconColor: string;
}[] = [
  {
    icon: "document-text",
    title: "Deal summaries",
    desc: "Executive recap of calls and notes with decisions, risks, and next steps.",
    bg: P.tealLight,
    iconColor: P.teal,
  },
  {
    icon: "checkmark-done-circle",
    title: "Action extraction",
    desc: "Extracts action items, owners, and due-date hints from messy notes.",
    bg: P.blueLight,
    iconColor: P.blue,
  },
  {
    icon: "mail",
    title: "Follow-up drafts",
    desc: "Builds polished stakeholder follow-ups you can review before sending.",
    bg: P.amberLight,
    iconColor: P.amber,
  },
  {
    icon: "mic",
    title: "Audio transcription",
    desc: "Whisper-ready transcript workflow for calls, interviews, and workshops.",
    bg: P.purpleLight,
    iconColor: P.purple,
  },
];

export default function AiScreen() {
  const fixture = isOfflineDemo();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, { paddingTop: 20 + insets.top }]}>
      <PreviewUserChip />
      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroRow}>
          <View style={styles.heroIconWrap}>
            <Ionicons name="sparkles" size={28} color="#fff" />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>AI workspace</Text>
            <Text style={styles.heroSub}>
              {fixture
                ? "Premium demo data · sample AI + Whisper outputs"
                : "Powered by Claude · runs server-side"}
            </Text>
          </View>
          <View style={styles.heroDecor}>
            <Ionicons name="sparkles" size={56} color="rgba(255,255,255,0.08)" />
          </View>
        </View>
        {/* Feature icon strip */}
        <View style={styles.heroFeatures}>
          {(
            [
              { icon: "document-text", label: "Summary" },
              { icon: "checkmark-done-circle", label: "Actions" },
              { icon: "mail", label: "Drafts" },
              { icon: "mic", label: "Audio" },
            ] as const
          ).map(({ icon, label }) => (
            <View key={label} style={styles.heroFeatureItem}>
              <View style={styles.heroFeatureIcon}>
                <Ionicons name={icon} size={18} color="rgba(255,255,255,0.85)" />
              </View>
              <Text style={styles.heroFeatureLabel}>{label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Stats row (demo only) */}
      {fixture && (
        <View style={styles.statsRow}>
          <StatPill icon="briefcase-outline" value={demoActiveDealsCount()} label="deals" color={P.teal} />
          <StatPill icon="people-outline" value={demoClientsCount()} label="clients" color={P.blue} />
          <StatPill icon="sparkles-outline" value={demoAiDraftsThisWeek()} label="drafts" color={P.purple} accent />
        </View>
      )}

      {/* CTA */}
      <Text style={styles.howLabel}>How to use</Text>
      <Link href="/(app)/(tabs)/deals" asChild>
        <Pressable style={styles.ctaBtn}>
          <Ionicons name="briefcase" size={18} color="#fff" />
          <Text style={styles.ctaText}>Open a deal to run AI</Text>
          <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" />
        </Pressable>
      </Link>

      {/* Feature cards */}
      <View style={styles.featureGrid}>
        {FEATURES.map((f) => (
          <View key={f.title} style={[styles.featureCard, { backgroundColor: f.bg }]}>
            <View style={[styles.featureIcon, { backgroundColor: "rgba(255,255,255,0.65)" }]}>
              <Ionicons name={f.icon} size={20} color={f.iconColor} />
            </View>
            <Text style={[styles.featureTitle, { color: f.iconColor }]}>{f.title}</Text>
            <Text style={styles.featureDesc}>{f.desc}</Text>
          </View>
        ))}
      </View>

      {/* Disclaimer */}
      <View style={styles.note}>
        <Ionicons name="lock-closed-outline" size={13} color={colors.muted} />
        <Text style={styles.noteText}>
          AI never auto-sends email or changes deal fields. All actions require your review.
        </Text>
      </View>
    </ScrollView>
  );
}

function StatPill({
  icon, value, label, color, accent,
}: {
  icon: IoniconName; value: number; label: string; color: string; accent?: boolean;
}) {
  return (
    <View style={[styles.statPill, accent && styles.statPillAccent]}>
      <Ionicons name={icon} size={14} color={color} />
      <Text style={[styles.statVal, { color }]}>{value}</Text>
      <Text style={styles.statLbl}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F4F4F5" },
  pad: { padding: 20, paddingBottom: 40 },

  hero: {
    backgroundColor: P.purple,
    borderRadius: 22,
    padding: 22,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: P.purple,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 10,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  heroIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  heroText: { flex: 1 },
  heroTitle: { fontSize: 22, fontWeight: "800", color: "#fff", letterSpacing: -0.5 },
  heroSub: { fontSize: 12, color: "rgba(255,255,255,0.65)", marginTop: 3, fontWeight: "500" },
  heroDecor: { position: "absolute", right: -10, bottom: -6 },
  heroFeatures: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.15)",
  },
  heroFeatureItem: { alignItems: "center", gap: 5, flex: 1 },
  heroFeatureIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  heroFeatureLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "rgba(255,255,255,0.5)",
    letterSpacing: 0.2,
  },

  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  statPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statPillAccent: { backgroundColor: P.purpleLight },
  statVal: { fontSize: 15, fontWeight: "800", letterSpacing: -0.5 },
  statLbl: { fontSize: 11, color: colors.muted, fontWeight: "600" },

  howLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.9,
    color: colors.muted,
    marginBottom: 10,
  },
  ctaBtn: {
    backgroundColor: P.teal,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 24,
    shadowColor: P.teal,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaText: { flex: 1, color: "#fff", fontWeight: "700", fontSize: 16 },

  featureGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 },
  featureCard: {
    width: "47.5%",
    borderRadius: 18,
    padding: 16,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  featureTitle: { fontSize: 13, fontWeight: "800", letterSpacing: -0.2 },
  featureDesc: { fontSize: 12, color: colors.muted, lineHeight: 17 },

  note: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
  },
  noteText: { flex: 1, fontSize: 12, color: colors.muted, lineHeight: 18 },
});
