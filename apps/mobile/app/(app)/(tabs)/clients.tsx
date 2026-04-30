import { colors } from "@dealflow/ui";
import { useCallback, useEffect, useState } from "react";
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

type ClientRow = {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
};

function Avatar({ name }: { name: string }) {
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export default function ClientsScreen() {
  const supabase = getSupabase();
  const offline = isOfflineDemo();
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const load = useCallback(async () => {
    if (offline) {
      setClients(
        demoClients.map((c) => ({
          id: c.id,
          name: c.name,
          company: c.company,
          email: c.email,
        })),
      );
      return;
    }
    if (!supabase) return;
    const ws = await getWorkspaceId(supabase);
    if (!ws) {
      setClients([]);
      return;
    }
    const { data } = await supabase
      .from("clients")
      .select("id, name, company, email")
      .eq("workspace_id", ws)
      .order("created_at", { ascending: false });
    setClients((data ?? []) as ClientRow[]);
  }, [offline, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createClient() {
    if (!name.trim()) {
      Alert.alert("Name required");
      return;
    }
    if (offline) {
      Alert.alert("Demo", "Client list is read-only in demo mode.");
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
    const { error } = await supabase.from("clients").insert({
      workspace_id: ws,
      name: name.trim(),
      company: company.trim() || null,
      email: email.trim() || null,
      phone: phone.trim() || null,
      created_by: user.id,
    });
    if (error) {
      Alert.alert("Error", error.message);
      return;
    }
    setName("");
    setCompany("");
    setEmail("");
    setPhone("");
    void load();
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
      <View style={styles.hero}>
        <Text style={styles.h1}>Clients</Text>
        <Text style={styles.sub}>Contact context next to every deal.</Text>
      </View>

      {!offline && (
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
          <Pressable style={styles.btn} onPress={() => void createClient()}>
            <Text style={styles.btnTxt}>Add client</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.sectionRow}>
        <Text style={styles.section}>All clients</Text>
        <Text style={styles.sectionMeta}>{clients.length}</Text>
      </View>
      {clients.length === 0 && (
        <Text style={styles.empty}>No clients yet.</Text>
      )}
      {clients.map((c) => (
        <View key={c.id} style={styles.card}>
          <Avatar name={c.name} />
          <View style={styles.cardContent}>
            <Text style={styles.clientName}>{c.name}</Text>
            <Text style={styles.meta}>
              {[c.company, c.email].filter(Boolean).join(" · ") || "No contact info"}
            </Text>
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
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    backgroundColor: colors.surface,
    marginBottom: 20,
    gap: 10,
  },
  formTitle: { fontWeight: "700", color: colors.ink, marginBottom: 4, fontSize: 15 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.ink,
  },
  btn: {
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 4,
  },
  btnTxt: { color: "#fff", fontWeight: "700", fontSize: 15 },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  section: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.3,
  },
  sectionMeta: { fontSize: 12, color: colors.muted, fontWeight: "600" },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    backgroundColor: colors.surface,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accentSoft,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    flexShrink: 0,
  },
  avatarText: { fontSize: 15, fontWeight: "700", color: colors.accent },
  cardContent: { flex: 1, minWidth: 0 },
  clientName: { fontSize: 16, fontWeight: "600", color: colors.ink },
  meta: { marginTop: 3, fontSize: 14, color: colors.muted },
  empty: { color: colors.muted, textAlign: "center", padding: 20 },
});
