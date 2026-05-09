import { colors } from "@dealflow/ui";
import { StyleSheet, Text, View } from "react-native";
import { useAuth } from "@/lib/auth-context";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? "").join("") || "PU";
}

export function PreviewUserChip() {
  const { session } = useAuth();
  if (!session?.user) return null;

  const fullName =
    (session.user.user_metadata?.full_name as string | undefined)?.trim() ||
    "Preview User";
  const email = session.user.email || "preview@dealflow.app";

  return (
    <View style={styles.wrap}>
      <View style={styles.avatar}>
        <Text style={styles.avatarTxt}>{initials(fullName)}</Text>
      </View>
      <View style={styles.meta}>
        <Text style={styles.name} numberOfLines={1}>
          {fullName}
        </Text>
        <Text style={styles.email} numberOfLines={1}>
          {email}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 999,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  meta: { flex: 1, minWidth: 0 },
  name: { color: colors.ink, fontSize: 12, fontWeight: "600" },
  email: { color: colors.muted, fontSize: 11 },
});
