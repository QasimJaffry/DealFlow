import { colors } from "@dealflow/ui";
import { Link, Redirect, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAuth } from "@/lib/auth-context";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";

export default function SettingsScreen() {
  const router = useRouter();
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
          ws ? "Workspace connected." : "No workspace — complete onboarding.",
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

  async function onSignOut() {
    await signOut();
    router.replace("/(auth)/login");
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
      <View style={styles.hero}>
        <Text style={styles.h1}>Settings</Text>
        <Text style={styles.sub}>
          Same Supabase account as the web app. AI features (including audio
          transcription) need EXPO_PUBLIC_WEB_API_URL pointing at your Next.js
          deployment.
        </Text>
      </View>

      {demoMode && (
        <View style={styles.banner}>
          <Text style={styles.bannerTxt}>
            Demo mode (no Supabase keys). Data shown is sample only.
          </Text>
        </View>
      )}

      {workspaceHint && <Text style={styles.ws}>{workspaceHint}</Text>}

      {!demoMode && (
        <View style={styles.actionsCard}>
          <Link href="/(auth)/onboarding" asChild>
            <Pressable style={styles.linkBtn}>
              <Text style={styles.linkBtnTxt}>Workspace onboarding</Text>
            </Pressable>
          </Link>
          <Pressable style={styles.outline} onPress={() => void onSignOut()}>
            <Text style={styles.outlineTxt}>Sign out</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  pad: { padding: 24, paddingBottom: 40 },
  hero: { marginBottom: 2 },
  h1: { fontSize: 24, fontWeight: "600", color: colors.ink },
  sub: { marginTop: 8, color: colors.muted, lineHeight: 22, fontSize: 14 },
  banner: {
    marginTop: 16,
    padding: 12,
    backgroundColor: colors.accentSoft,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bannerTxt: { color: colors.ink, fontSize: 14 },
  ws: { marginTop: 12, color: colors.muted, fontSize: 14 },
  actionsCard: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
    padding: 14,
  },
  linkBtn: { marginTop: 2 },
  linkBtnTxt: { color: colors.supportBlue, fontWeight: "600", fontSize: 16 },
  outline: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  outlineTxt: { color: colors.ink, fontWeight: "600" },
});
