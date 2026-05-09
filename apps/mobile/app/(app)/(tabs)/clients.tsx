import { colors } from "@dealflow/ui";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { demoClients } from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";
import { PreviewUserChip } from "@/components/preview-user-chip";

type ClientRow = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
};

const AVATAR_COLORS = [
  "#0F766E", "#7C3AED", "#2563EB", "#D97706",
  "#DC2626", "#059669", "#0891B2", "#DB2777",
];

function avatarColor(name: string) {
  return AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
}

function Avatar({ name }: { name: string }) {
  const bg = avatarColor(name);
  return (
    <View style={[styles.avatar, { backgroundColor: bg }]}>
      <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export default function ClientsScreen() {
  const supabase = getSupabase();
  const offline = isOfflineDemo();
  const insets = useSafeAreaInsets();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    if (offline) {
      setClients((prev) =>
        prev.length
          ? prev
          : demoClients.map((c) => ({ id: c.id, name: c.name, company: c.company, email: c.email })),
      );
      return;
    }
    if (!supabase) return;
    const ws = await getWorkspaceId(supabase);
    if (!ws) { setClients([]); return; }
    const { data } = await supabase
      .from("clients").select("id, name, company, email")
      .eq("workspace_id", ws).order("created_at", { ascending: false });
    setClients((data ?? []) as ClientRow[]);
  }, [offline, supabase]);

  useEffect(() => { void load(); }, [load]);

  async function createClient() {
    if (!name.trim()) { Alert.alert("Name required"); return; }
    if (offline) {
      setClients((prev) => [
        {
          id: `offline-client-${Date.now()}`,
          name: name.trim(),
          company: company.trim() || null,
          email: email.trim() || null,
        },
        ...prev,
      ]);
      setName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setFormOpen(false);
      return;
    }
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { Alert.alert("Sign in required"); return; }
    const ws = await getWorkspaceId(supabase);
    if (!ws) { Alert.alert("Workspace", "Finish onboarding first."); return; }
    const { error } = await supabase.from("clients").insert({
      workspace_id: ws, name: name.trim(), company: company.trim() || null,
      email: email.trim() || null, phone: phone.trim() || null, created_by: user.id,
    });
    if (error) { Alert.alert("Error", error.message); return; }
    setName(""); setCompany(""); setEmail(""); setPhone(""); setFormOpen(false);
    void load();
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={[styles.pad, { paddingTop: 20 + insets.top }]}>
      <PreviewUserChip />
      {/* Header — avatar strip shows your network at a glance */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View style={styles.avatarStrip}>
            {clients.slice(0, 5).map((c, i) => (
              <View
                key={c.id}
                style={[
                  styles.avatarBubble,
                  { backgroundColor: avatarColor(c.name), marginLeft: i > 0 ? -12 : 0, zIndex: 5 - i },
                ]}
              >
                <Text style={styles.avatarBubbleLetter}>{c.name.charAt(0).toUpperCase()}</Text>
              </View>
            ))}
            {clients.length > 5 && (
              <View style={[styles.avatarBubble, styles.avatarBubbleMore, { marginLeft: -12 }]}>
                <Text style={styles.avatarBubbleMoreTxt}>+{clients.length - 5}</Text>
              </View>
            )}
            {clients.length === 0 && (
              <View style={[styles.avatarBubble, styles.avatarBubbleEmpty]}>
                <Ionicons name="person-add-outline" size={16} color="rgba(255,255,255,0.5)" />
              </View>
            )}
          </View>
          <Pressable
            style={[styles.addBtn, formOpen && styles.addBtnActive]}
            onPress={() => setFormOpen((v) => !v)}
          >
            <Ionicons name={formOpen ? "close" : "add"} size={22} color="rgba(255,255,255,0.9)" />
          </Pressable>
        </View>
        <Text style={styles.headerEyebrow}>YOUR NETWORK</Text>
        <Text style={styles.headerTitle}>Clients</Text>
        <Text style={styles.headerSub}>
          {clients.length} contact{clients.length !== 1 ? "s" : ""} tracked
        </Text>
      </View>

      {/* Create form */}
      {formOpen && (
        <View style={styles.form}>
          <Text style={styles.formTitle}>New client</Text>
          <TextInput
            style={styles.input}
            placeholder="Name *"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Company"
            placeholderTextColor={colors.muted}
            value={company}
            onChangeText={setCompany}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={colors.muted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder="Phone"
            placeholderTextColor={colors.muted}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          <Pressable style={styles.createBtn} onPress={() => void createClient()}>
            <Text style={styles.createBtnTxt}>Add client</Text>
          </Pressable>
        </View>
      )}

      {/* List */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>All clients</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{clients.length}</Text>
        </View>
      </View>

      {clients.length === 0 && (
        <View style={styles.emptyWrap}>
          <Ionicons name="people-outline" size={40} color={colors.muted + "55"} />
          <Text style={styles.emptyText}>No clients yet</Text>
        </View>
      )}

      {clients.map((c) => (
        <View key={c.id} style={styles.card}>
          <Avatar name={c.name} />
          <View style={styles.cardContent}>
            <Text style={styles.clientName}>{c.name}</Text>
            {c.company && (
              <View style={styles.metaRow}>
                <Ionicons name="business-outline" size={11} color={colors.muted} />
                <Text style={styles.meta}>{c.company}</Text>
              </View>
            )}
            {c.email && (
              <View style={styles.metaRow}>
                <Ionicons name="mail-outline" size={11} color={colors.muted} />
                <Text style={styles.meta}>{c.email}</Text>
              </View>
            )}
            {!c.company && !c.email && (
              <Text style={styles.meta}>No contact info</Text>
            )}
          </View>
          <View style={styles.cardArrow}>
            <Ionicons name="chevron-forward" size={16} color={colors.muted + "88"} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F4F4F5" },
  pad: { padding: 20, paddingBottom: 40 },

  headerCard: {
    backgroundColor: "#1E3A5F",
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#1E3A5F",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  avatarStrip: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatarBubble: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#1E3A5F",
  },
  avatarBubbleLetter: { fontSize: 16, fontWeight: "800", color: "#fff" },
  avatarBubbleMore: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderColor: "rgba(255,255,255,0.2)",
  },
  avatarBubbleMoreTxt: { fontSize: 11, fontWeight: "700", color: "rgba(255,255,255,0.7)" },
  avatarBubbleEmpty: {
    backgroundColor: "rgba(255,255,255,0.08)",
    borderColor: "rgba(255,255,255,0.12)",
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
  headerSub: {
    fontSize: 13,
    color: "rgba(255,255,255,0.4)",
    fontWeight: "500",
    marginTop: 3,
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
  addBtnActive: { backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.08)" },

  form: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    gap: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  formTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
  input: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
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
    marginBottom: 12,
  },
  sectionTitle: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.ink },
  countBadge: { backgroundColor: colors.border, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  countText: { fontSize: 11, fontWeight: "700", color: colors.muted },

  emptyWrap: { paddingTop: 48, alignItems: "center", gap: 10 },
  emptyText: { color: colors.muted, fontSize: 15, fontWeight: "500" },

  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  avatarText: { fontSize: 18, fontWeight: "800", color: "#fff" },
  cardContent: { flex: 1, minWidth: 0, gap: 3 },
  clientName: { fontSize: 16, fontWeight: "700", color: colors.ink },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  meta: { fontSize: 13, color: colors.muted, fontWeight: "500" },
  cardArrow: { marginLeft: 8, flexShrink: 0 },
});
