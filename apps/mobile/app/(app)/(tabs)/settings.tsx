import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Link, Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/lib/auth-context";
import { demoWorkspaceSnapshot } from "@/lib/demo-fixtures";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

const P = {
  slate: "#0F172A",
  teal: "#0F766E",
};

function initialsFromUser(fullName: string | undefined, email: string | undefined) {
  const name = fullName?.trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean).slice(0, 2);
    return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
  }
  if (email) {
    const c = email[0]?.toUpperCase() ?? "?";
    return c + (email.split("@")[1]?.[0]?.toUpperCase() ?? "");
  }
  return "—";
}

function displayName(fullName: string | undefined, email: string | undefined) {
  const n = fullName?.trim();
  if (n) return n;
  if (email) {
    const local = email.split("@")[0] ?? email;
    return local.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "Your account";
}

function SectionHeader({ label }: { label: string }) {
  return (
    <Text style={styles.sectionEyebrow} accessibilityRole="header">
      {label}
    </Text>
  );
}

function Row({
  icon,
  title,
  subtitle,
  right,
  onPress,
}: {
  icon: IoniconName;
  title: string;
  subtitle?: string;
  right?: string;
  onPress?: () => void;
}) {
  const inner = (
    <>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={P.teal} />
      </View>
      <View style={styles.rowBody}>
        <Text style={styles.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right ? <Text style={styles.rowRight}>{right}</Text> : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        android_ripple={{ color: "rgba(0,0,0,0.06)" }}
      >
        {inner}
      </Pressable>
    );
  }

  return <View style={styles.row}>{inner}</View>;
}

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { session, demoMode, signOut } = useAuth();
  const [workspaceHint, setWorkspaceHint] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (demoMode || !session) {
        setWorkspaceHint(null);
        return;
      }
      const supabase = getSupabase();
      if (!supabase) return;
      const ws = await getWorkspaceId(supabase);
      if (!cancelled) {
        setWorkspaceHint(
          ws ? "Connected to your workspace." : "Create a workspace to sync deals and clients.",
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, demoMode]);

  if (!demoMode && !session) {
    return <Redirect href="/(auth)/login" />;
  }

  const email = session?.user?.email ?? "";
  const fullName = session?.user?.user_metadata?.full_name as string | undefined;
  const label = displayName(fullName, email);
  const initials = initialsFromUser(fullName, email);

  async function confirmSignOut() {
    Alert.alert(
      "Sign out?",
      "You will need to sign in again to open your workspace.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          style: "destructive",
          onPress: async () => {
            await signOut();
            router.replace("/(auth)/login");
          },
        },
      ],
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingTop: 16 + insets.top, paddingBottom: Math.max(insets.bottom, 28) + 24 },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={styles.heroIconWrap}>
            <Ionicons name="settings-sharp" size={26} color="#fff" />
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroTitle}>Settings</Text>
            <Text style={styles.heroSub}>Account, workspace, and sign-in</Text>
          </View>
        </View>
        {demoMode && (
          <View style={styles.demoPill}>
            <Ionicons name="flask" size={14} color="rgba(255,255,255,0.95)" />
            <Text style={styles.demoPillTxt}>Demo data · no backend required</Text>
          </View>
        )}
      </View>

      {session?.user && (
        <>
          <SectionHeader label="Account" />
          <View style={styles.card}>
            <View style={styles.accountBlock}>
              <View style={styles.avatar}>
                <Text style={styles.avatarTxt}>{initials}</Text>
              </View>
              <View style={styles.accountMeta}>
                <Text style={styles.accountName} numberOfLines={1}>
                  {label}
                </Text>
                <Text style={styles.accountEmail} numberOfLines={1}>
                  {email || "Not signed in"}
                </Text>
                <View style={styles.badgeRow}>
                  <View style={[styles.badge, demoMode ? styles.badgeDemo : styles.badgeLive]}>
                    <Text style={[styles.badgeTxt, demoMode ? styles.badgeTxtDemo : styles.badgeTxtLive]}>
                      {demoMode ? "Preview session" : "Supabase"}
                    </Text>
                  </View>
                  <Text style={styles.roleHint}>Owner</Text>
                </View>
              </View>
            </View>
          </View>
        </>
      )}

      <SectionHeader label="Workspace" />
      <View style={styles.card}>
        {demoMode ? (
          <>
            <Text style={styles.wsName}>{demoWorkspaceSnapshot.name}</Text>
            <View style={styles.wsGrid}>
              <View style={styles.wsChip}>
                <Ionicons name="ribbon-outline" size={16} color={P.teal} />
                <Text style={styles.wsChipLabel}>{demoWorkspaceSnapshot.plan}</Text>
              </View>
              <View style={styles.wsChip}>
                <Ionicons name="people-outline" size={16} color={P.teal} />
                <Text style={styles.wsChipLabel}>{demoWorkspaceSnapshot.memberCount} members</Text>
              </View>
              <View style={styles.wsChip}>
                <Ionicons name="shield-checkmark-outline" size={16} color={P.teal} />
                <Text style={styles.wsChipLabel}>{demoWorkspaceSnapshot.yourRole}</Text>
              </View>
            </View>
          </>
        ) : (
          <>
            <Row
              icon="business-outline"
              title="Workspace status"
              subtitle={workspaceHint ?? "Checking…"}
            />
            <View style={styles.cardDivider} />
            <Text style={styles.hintInline}>
              Same account as the web app. Finish onboarding if you have not created a workspace yet.
            </Text>
          </>
        )}
      </View>

      <SectionHeader label="AI & integrations" />
      <View style={styles.card}>
        <Row
          icon="sparkles-outline"
          title="AI features"
          subtitle="Point EXPO_PUBLIC_WEB_API_URL at your Next.js app for server-side AI and transcription."
        />
      </View>

      <SectionHeader label="Actions" />
      <View style={styles.card}>
        {!demoMode && (
          <>
            <Link href="/(auth)/onboarding" asChild>
              <Pressable
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                android_ripple={{ color: "rgba(0,0,0,0.06)" }}
              >
                <View style={styles.rowIcon}>
                  <Ionicons name="rocket-outline" size={20} color={P.teal} />
                </View>
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle}>Workspace setup</Text>
                  <Text style={styles.rowSubtitle}>Name your workspace or switch org</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} style={styles.rowChevron} />
              </Pressable>
            </Link>
            <View style={styles.cardDivider} />
          </>
        )}
        <Pressable
          onPress={() => void confirmSignOut()}
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          android_ripple={{ color: "rgba(220,38,38,0.08)" }}
        >
          <View style={styles.rowIconDanger}>
            <Ionicons name="log-out-outline" size={20} color={colors.danger} />
          </View>
          <View style={styles.rowBody}>
            <Text style={styles.rowTitleDanger}>Sign out</Text>
            <Text style={styles.rowSubtitle}>End session on this device</Text>
          </View>
        </Pressable>
      </View>

      <Text style={styles.footer}>Dealflow AI · v1</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 20 },
  sectionEyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: colors.muted,
    marginTop: 22,
    marginBottom: 10,
    marginLeft: 2,
  },
  hero: {
    backgroundColor: P.slate,
    borderRadius: 22,
    padding: 20,
    marginBottom: 4,
    ...Platform.select({
      ios: {
        shadowColor: P.slate,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
      },
      android: { elevation: 10 },
      default: {},
    }),
  },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  heroIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroText: { flex: 1, minWidth: 0 },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  heroSub: {
    marginTop: 4,
    fontSize: 14,
    color: "rgba(255,255,255,0.55)",
    fontWeight: "500",
  },
  demoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(20,184,166,0.22)",
  },
  demoPillTxt: {
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255,255,255,0.95)",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#0F172A",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 14,
      },
      android: { elevation: 3 },
      default: {},
    }),
  },
  accountBlock: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: P.teal,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarTxt: { color: "#fff", fontSize: 18, fontWeight: "800" },
  accountMeta: { flex: 1, minWidth: 0 },
  accountName: { fontSize: 18, fontWeight: "700", color: colors.ink, letterSpacing: -0.3 },
  accountEmail: { marginTop: 4, fontSize: 14, color: colors.muted },
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeDemo: { backgroundColor: colors.accentSoft },
  badgeLive: { backgroundColor: "#E0E7FF" },
  badgeTxt: { fontSize: 11, fontWeight: "700" },
  badgeTxtDemo: { color: P.teal },
  badgeTxtLive: { color: "#3730A3" },
  roleHint: { fontSize: 12, fontWeight: "600", color: colors.muted },
  wsName: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.2,
    marginBottom: 14,
  },
  wsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  wsChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  wsChipLabel: { fontSize: 13, fontWeight: "600", color: colors.ink },
  hintInline: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.muted,
    marginTop: 4,
  },
  cardDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginHorizontal: -4,
    paddingVertical: 4,
    paddingHorizontal: 4,
    borderRadius: 12,
  },
  rowPressed: { opacity: 0.92 },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowIconDanger: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  rowBody: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: 16, fontWeight: "600", color: colors.ink },
  rowTitleDanger: { fontSize: 16, fontWeight: "700", color: colors.danger },
  rowSubtitle: { marginTop: 3, fontSize: 13, lineHeight: 18, color: colors.muted },
  rowRight: { fontSize: 14, fontWeight: "700", color: colors.ink },
  rowChevron: { marginLeft: -4 },
  footer: {
    marginTop: 28,
    textAlign: "center",
    fontSize: 12,
    color: colors.muted,
    fontWeight: "500",
  },
});
