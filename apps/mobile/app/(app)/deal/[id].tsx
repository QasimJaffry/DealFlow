import {
  DEAL_STAGE_LABELS,
  DEAL_STAGES,
  PRIORITIES,
  type DealStage,
} from "@dealflow/shared";
import { colors } from "@dealflow/ui";
import { Buffer } from "buffer";
import * as DocumentPicker from "expo-document-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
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

import { postAi } from "@/lib/api";
import { demoDealDetailForId } from "@/lib/demo-fixtures";
import { isOfflineDemo } from "@/lib/offline-demo";
import { getSupabase } from "@/lib/supabase";
import { getWorkspaceId } from "@/lib/workspace";

type DealRow = {
  id: string;
  title: string;
  stage: DealStage;
  priority: string;
  workspace_id: string;
  client_id: string | null;
  last_activity_at: string | null;
};

type ActivityRow = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  created_at: string;
};

type ReminderRow = {
  id: string;
  title: string;
  due_at: string;
  status: string;
};

type FileRow = {
  id: string;
  file_name: string;
  storage_path: string;
  created_at: string;
  size_bytes: number | null;
};

type ExtractedAction = { title: string; dueHint?: string };

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  return Buffer.from(new Uint8Array(buffer)).toString("base64");
}

export default function DealDetailScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = String(rawId ?? "");
  const router = useRouter();
  const navigation = useNavigation();
  const offline = isOfflineDemo();
  const supabase = getSupabase();

  const [deal, setDeal] = useState<DealRow | null>(null);
  const [clientName, setClientName] = useState<string | null>(null);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [reminders, setReminders] = useState<ReminderRow[]>([]);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [aiPanel, setAiPanel] = useState<string | null>(null);
  const [pendingActions, setPendingActions] = useState<ExtractedAction[] | null>(
    null,
  );
  const [selectedActionIdx, setSelectedActionIdx] = useState<Set<number>>(
    () => new Set(),
  );
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDue, setReminderDue] = useState("");
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: d, error } = await supabase
      .from("deals")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error || !d) {
      setDeal(null);
      setLoading(false);
      return;
    }
    setDeal(d as DealRow);
    if (d.client_id) {
      const { data: c } = await supabase
        .from("clients")
        .select("name")
        .eq("id", d.client_id)
        .maybeSingle();
      setClientName(c?.name ?? null);
    } else {
      setClientName(null);
    }
    const { data: acts } = await supabase
      .from("activities")
      .select("id, type, title, body, created_at")
      .eq("deal_id", id)
      .order("created_at", { ascending: false });
    setActivities((acts ?? []) as ActivityRow[]);
    const { data: rem } = await supabase
      .from("reminders")
      .select("id, title, due_at, status")
      .eq("deal_id", id)
      .order("due_at", { ascending: true });
    setReminders((rem ?? []) as ReminderRow[]);
    const { data: fil } = await supabase
      .from("files")
      .select("id, file_name, storage_path, created_at, size_bytes")
      .eq("deal_id", id)
      .order("created_at", { ascending: false });
    setFiles((fil ?? []) as FileRow[]);
    setLoading(false);
  }, [id, supabase]);

  useEffect(() => {
    if (offline) {
      setLoading(false);
      return;
    }
    void load();
  }, [load, offline]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: deal?.title ?? "Deal",
    });
  }, [navigation, deal?.title]);

  async function addNote() {
    if (!supabase || !deal || !note.trim()) return;
    setBusy("note");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("activities").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      actor_id: user.id,
      type: "note",
      title: "Note",
      body: note.trim(),
    });
    await supabase
      .from("deals")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", deal.id);
    setNote("");
    setBusy(null);
    await load();
  }

  async function updateStage(stage: DealStage) {
    if (!supabase || !deal) return;
    setBusy("stage");
    await supabase
      .from("deals")
      .update({ stage, updated_at: new Date().toISOString() })
      .eq("id", deal.id);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        actor_id: user.id,
        type: "status_change",
        title: "Stage updated",
        body: `Stage → ${DEAL_STAGE_LABELS[stage]}`,
        metadata: { stage },
      });
    }
    setBusy(null);
    await load();
  }

  async function updatePriority(priority: string) {
    if (!supabase || !deal) return;
    setBusy("priority");
    await supabase
      .from("deals")
      .update({ priority, updated_at: new Date().toISOString() })
      .eq("id", deal.id);
    setBusy(null);
    await load();
  }

  async function addReminder() {
    if (!supabase || !deal || !reminderTitle.trim() || !reminderDue) return;
    setBusy("reminder");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("reminders").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      user_id: user.id,
      title: reminderTitle.trim(),
      due_at: new Date(reminderDue).toISOString(),
      status: "pending",
      channel: "in_app",
    });
    await supabase.from("activities").insert({
      workspace_id: deal.workspace_id,
      deal_id: deal.id,
      actor_id: user.id,
      type: "reminder_set",
      title: "Reminder set",
      body: reminderTitle.trim(),
    });
    setReminderTitle("");
    setReminderDue("");
    setBusy(null);
    await load();
  }

  async function uploadFile() {
    if (!supabase || !deal) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setBusy("file");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(null);
      return;
    }
    const path = `${deal.workspace_id}/${deal.id}/${Date.now()}-${asset.name.replace(/[^\w.-]+/g, "_")}`;
    try {
      const res = await fetch(asset.uri);
      const blob = await res.blob();
      const { error: upErr } = await supabase.storage
        .from("dealflow-files")
        .upload(path, blob, {
          contentType: asset.mimeType ?? "application/octet-stream",
          upsert: false,
        });
      if (upErr) {
        setUploadMsg(`Upload failed: ${upErr.message}`);
        setBusy(null);
        return;
      }
      setUploadMsg(null);
      await supabase.from("files").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        uploaded_by: user.id,
        file_name: asset.name,
        mime_type: asset.mimeType ?? null,
        storage_path: path,
        size_bytes: asset.size ?? null,
      });
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        actor_id: user.id,
        type: "file_upload",
        title: "File uploaded",
        body: asset.name,
        metadata: { path },
      });
    } catch (e) {
      setUploadMsg(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(null);
    await load();
  }

  async function createTasksFromActions() {
    if (!supabase || !deal || !pendingActions?.length) return;
    setBusy("tasks");
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const toCreate = pendingActions.filter((_, i) => selectedActionIdx.has(i));
    for (const a of toCreate) {
      await supabase.from("tasks").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        created_by: user.id,
        assignee_id: user.id,
        title: a.title.slice(0, 500),
        description: a.dueHint ? `Hint: ${a.dueHint}` : null,
        status: "todo",
        priority: "medium",
      });
    }
    if (toCreate.length) {
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        actor_id: user.id,
        type: "task_created",
        title: "Tasks from AI",
        body: `Created ${toCreate.length} task(s) from extracted actions.`,
      });
    }
    setPendingActions(null);
    setSelectedActionIdx(new Set());
    setBusy(null);
    await load();
  }

  async function runAi(kind: "summary" | "actions" | "follow-up") {
    if (!supabase || !deal || !note.trim()) {
      setAiPanel("Add note text first.");
      return;
    }
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      Alert.alert("Session", "Sign in again to use AI.");
      return;
    }
    setBusy(kind);
    setAiPanel(null);
    if (kind !== "actions") setPendingActions(null);
    const payload = {
      rawText: note.trim(),
      dealTitle: deal.title,
      clientName: clientName ?? undefined,
      stage: DEAL_STAGE_LABELS[deal.stage],
    };
    try {
      const path =
        kind === "summary"
          ? ("/api/ai/summary" as const)
          : kind === "actions"
            ? ("/api/ai/actions" as const)
            : ("/api/ai/follow-up" as const);
      const body =
        kind === "follow-up"
          ? { rawText: note.trim(), tone: "professional" as const }
          : kind === "actions"
            ? { rawText: note.trim(), context: deal.title }
            : payload;
      const res = await postAi(path, token, body as Record<string, unknown>);
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(json.error ?? "AI request failed"));

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      let textOut = "";
      if (kind === "summary") {
        textOut = `${json.concise as string}\n\n${json.detailed as string}`;
      } else if (kind === "actions") {
        textOut = JSON.stringify(json, null, 2);
        const actions = json.actions as ExtractedAction[] | undefined;
        if (actions?.length) {
          setPendingActions(actions);
          setSelectedActionIdx(new Set(actions.map((_, i) => i)));
        }
      } else {
        textOut = json.draft as string;
      }

      const kindKey =
        kind === "follow-up"
          ? "follow_up"
          : kind === "actions"
            ? "actions"
            : "summary";

      await supabase.from("ai_generations").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        kind: kindKey,
        provider: "openrouter",
        model: null,
        input_snapshot: payload as Record<string, unknown>,
        output_text: textOut,
        output_json: kind === "actions" ? json : null,
        status: "completed",
      });

      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id,
        deal_id: deal.id,
        actor_id: user.id,
        type: "ai_summary",
        title:
          kind === "summary"
            ? "AI summary"
            : kind === "actions"
              ? "AI action extraction"
              : "AI follow-up draft",
        body: textOut.slice(0, 20000),
        metadata: { kind },
      });

      setAiPanel(textOut);
    } catch (e) {
      setAiPanel(
        e instanceof Error
          ? e.message
          : "Something went wrong. Your note was not changed.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function transcribeAudioToNote() {
    if (!supabase) return;
    const result = await DocumentPicker.getDocumentAsync({
      type: ["audio/*"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];

    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      Alert.alert("Session", "Sign in again to transcribe audio.");
      return;
    }

    setBusy("transcribe");
    try {
      const res = await fetch(asset.uri);
      const blob = await res.blob();
      const bytes = await blob.arrayBuffer();
      const audioBase64 = arrayBufferToBase64(bytes);

      const apiRes = await postAi("/api/ai/transcribe", token, {
        audioBase64,
        mimeType: asset.mimeType ?? blob.type ?? "audio/webm",
      });
      const json = (await apiRes.json()) as { text?: string; error?: string };
      if (!apiRes.ok) throw new Error(json.error ?? "Transcription failed");
      if (!json.text?.trim()) throw new Error("No speech detected.");

      setNote((prev) => {
        const spacer = prev.trim() ? "\n\n" : "";
        return `${prev}${spacer}${json.text!.trim()}`;
      });
      setAiPanel(`Transcribed ${asset.name}`);
    } catch (e) {
      Alert.alert(
        "Transcription failed",
        e instanceof Error ? e.message : "Could not transcribe this file.",
      );
    } finally {
      setBusy(null);
    }
  }

  if (offline) {
    const fx = demoDealDetailForId(id);
    if (!fx) {
      return (
        <View style={styles.center}>
          <Text style={styles.muted}>Deal not found.</Text>
          <Pressable onPress={() => router.back()} style={styles.link}>
            <Text style={styles.linkTxt}>← Back</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
        <Text style={styles.h1}>{fx.title}</Text>
        <Text style={styles.sub}>
          {fx.clientName} · {DEAL_STAGE_LABELS[fx.stage]} · {fx.priority} priority
        </Text>
        <Text style={styles.demoBanner}>Demo — read-only</Text>
        <Text style={styles.section}>Sample note</Text>
        <Text style={styles.noteBox}>{fx.sampleNote}</Text>
        <Text style={styles.section}>AI preview</Text>
        <Text style={styles.noteBox}>{fx.aiSummaryPreview}</Text>
      </ScrollView>
    );
  }

  if (!supabase) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Supabase not configured.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!deal) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Deal not found or inaccessible.</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.linkTxt}>← Back to deals</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.pad}>
      <Pressable onPress={() => router.back()}>
        <Text style={styles.back}>← All deals</Text>
      </Pressable>
      <Text style={styles.h1}>{deal.title}</Text>
      <Text style={styles.sub}>
        {clientName ? `${clientName} · ` : ""}
        {DEAL_STAGE_LABELS[deal.stage]} · {deal.priority} priority
      </Text>

      <View style={styles.aiRow}>
        <Pressable
          style={[styles.aiBtn, styles.aiSecondary]}
          disabled={!!busy}
          onPress={() => void runAi("summary")}
        >
          <Text style={styles.aiBtnTxtDark}>AI summary</Text>
        </Pressable>
        <Pressable
          style={[styles.aiBtn, styles.aiSecondary]}
          disabled={!!busy}
          onPress={() => void runAi("actions")}
        >
          <Text style={styles.aiBtnTxtDark}>Extract actions</Text>
        </Pressable>
        <Pressable
          style={styles.aiBtn}
          disabled={!!busy}
          onPress={() => void runAi("follow-up")}
        >
          <Text style={styles.aiBtnTxt}>Follow-up</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>Stage & priority</Text>
      <View style={styles.rowWrap}>
        {DEAL_STAGES.map((s) => (
          <Pressable
            key={s}
            style={[styles.chip, deal.stage === s && styles.chipOn]}
            onPress={() => void updateStage(s)}
            disabled={!!busy}
          >
            <Text style={deal.stage === s ? styles.chipTxtOn : styles.chipTxt}>
              {DEAL_STAGE_LABELS[s]}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.rowWrap}>
        {PRIORITIES.map((p) => (
          <Pressable
            key={p}
            style={[styles.chip, deal.priority === p && styles.chipOn]}
            onPress={() => void updatePriority(p)}
            disabled={!!busy}
          >
            <Text style={deal.priority === p ? styles.chipTxtOn : styles.chipTxt}>
              {p}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.section}>Add note</Text>
      <Text style={styles.hint}>
        Type a call note or paste a transcript. AI uses this text.
      </Text>
      <Pressable
        style={[styles.aiBtn, styles.aiSecondary, !!busy && styles.disabled]}
        disabled={!!busy}
        onPress={() => void transcribeAudioToNote()}
      >
        <Text style={styles.aiBtnTxtDark}>
          {busy === "transcribe" ? "Transcribing..." : "Transcribe audio file"}
        </Text>
      </Pressable>
      <TextInput
        style={styles.textarea}
        multiline
        value={note}
        onChangeText={setNote}
        placeholder="Met with client…"
        placeholderTextColor={colors.muted}
      />
      <Pressable
        style={[styles.primaryBtn, (!note.trim() || !!busy) && styles.disabled]}
        disabled={!!busy || !note.trim()}
        onPress={() => void addNote()}
      >
        <Text style={styles.primaryBtnTxt}>Save to timeline</Text>
      </Pressable>

      {aiPanel ? (
        <View style={styles.aiOut}>
          <Text style={styles.aiOutTitle}>AI output</Text>
          <Text style={styles.aiOutBody}>{aiPanel}</Text>
        </View>
      ) : null}

      {pendingActions && pendingActions.length > 0 ? (
        <View style={styles.approveBox}>
          <Text style={styles.section}>Approve tasks from AI</Text>
          {pendingActions.map((a, i) => (
            <Pressable
              key={i}
              style={styles.checkRow}
              onPress={() => {
                setSelectedActionIdx((prev) => {
                  const n = new Set(prev);
                  if (n.has(i)) n.delete(i);
                  else n.add(i);
                  return n;
                });
              }}
            >
              <Text style={styles.checkMark}>
                {selectedActionIdx.has(i) ? "☑" : "☐"}
              </Text>
              <Text style={styles.actionTitle}>{a.title}</Text>
            </Pressable>
          ))}
          <Pressable
            style={[styles.primaryBtn, selectedActionIdx.size === 0 && styles.disabled]}
            disabled={!!busy || selectedActionIdx.size === 0}
            onPress={() => void createTasksFromActions()}
          >
            <Text style={styles.primaryBtnTxt}>Create selected tasks</Text>
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.section}>Reminders</Text>
      <TextInput
        style={styles.input}
        placeholder="Title"
        placeholderTextColor={colors.muted}
        value={reminderTitle}
        onChangeText={setReminderTitle}
      />
      <TextInput
        style={styles.input}
        placeholder="Due (ISO datetime)"
        placeholderTextColor={colors.muted}
        value={reminderDue}
        onChangeText={setReminderDue}
        autoCapitalize="none"
      />
      <Pressable
        style={styles.secondaryBtn}
        onPress={() => void addReminder()}
        disabled={!!busy || !reminderTitle.trim() || !reminderDue}
      >
        <Text style={styles.secondaryBtnTxt}>Add reminder</Text>
      </Pressable>
      {reminders.map((r) => (
        <Text key={r.id} style={styles.listItem}>
          {r.title} · {new Date(r.due_at).toLocaleString()} · {r.status}
        </Text>
      ))}

      <Text style={styles.section}>Files</Text>
      {uploadMsg ? <Text style={styles.err}>{uploadMsg}</Text> : null}
      <Pressable
        style={styles.secondaryBtn}
        onPress={() => void uploadFile()}
        disabled={!!busy}
      >
        <Text style={styles.secondaryBtnTxt}>Pick file to upload</Text>
      </Pressable>
      {files.map((f) => (
        <Text key={f.id} style={styles.listItem}>
          {f.file_name} ({f.size_bytes ?? "?"} bytes)
        </Text>
      ))}

      <Text style={styles.section}>Activity</Text>
      {activities.map((a) => (
        <View key={a.id} style={styles.actCard}>
          <View style={styles.actHead}>
            <Text style={styles.actTitle}>{a.title}</Text>
            <Text style={styles.actDate}>
              {new Date(a.created_at).toLocaleString()}
            </Text>
          </View>
          {a.body ? <Text style={styles.actBody}>{a.body}</Text> : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  pad: { padding: 16, paddingBottom: 48 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  muted: { color: colors.muted, textAlign: "center" },
  link: { marginTop: 12 },
  linkTxt: { color: colors.supportBlue, fontWeight: "600" },
  back: { color: colors.supportBlue, fontWeight: "600", marginBottom: 8 },
  h1: { fontSize: 24, fontWeight: "600", color: colors.ink },
  sub: { marginTop: 6, color: colors.muted, fontSize: 15 },
  demoBanner: {
    marginTop: 12,
    padding: 8,
    backgroundColor: colors.accentSoft,
    borderRadius: 8,
    color: colors.accent,
    fontWeight: "600",
  },
  section: {
    marginTop: 20,
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  hint: { marginTop: 6, color: colors.muted, fontSize: 14, lineHeight: 20 },
  noteBox: {
    marginTop: 8,
    padding: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.ink,
    lineHeight: 22,
  },
  aiRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  aiBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.accent,
  },
  aiSecondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  aiBtnTxt: { color: "#fff", fontWeight: "600", fontSize: 13 },
  aiBtnTxtDark: { color: colors.ink, fontWeight: "600", fontSize: 13 },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipOn: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  chipTxt: { fontSize: 13, color: colors.ink },
  chipTxtOn: { fontSize: 13, color: colors.accent, fontWeight: "600" },
  textarea: {
    marginTop: 8,
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    textAlignVertical: "top",
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  input: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
  },
  primaryBtn: {
    marginTop: 10,
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryBtnTxt: { color: "#fff", fontWeight: "600" },
  secondaryBtn: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: colors.surface,
  },
  secondaryBtnTxt: { color: colors.ink, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  aiOut: {
    marginTop: 16,
    padding: 14,
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  aiOutTitle: { fontWeight: "600", color: colors.accent },
  aiOutBody: { marginTop: 8, color: colors.ink, lineHeight: 22, fontSize: 14 },
  approveBox: {
    marginTop: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  checkRow: { flexDirection: "row", gap: 10, marginTop: 10, alignItems: "flex-start" },
  checkMark: { fontSize: 18 },
  actionTitle: { flex: 1, color: colors.ink, fontSize: 14 },
  listItem: { marginTop: 6, color: colors.muted, fontSize: 14 },
  err: { color: colors.danger, marginTop: 8 },
  actCard: {
    marginTop: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  actHead: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  actTitle: { fontWeight: "600", color: colors.ink, flex: 1 },
  actDate: { fontSize: 12, color: colors.muted },
  actBody: { marginTop: 8, color: colors.muted, fontSize: 14, lineHeight: 20 },
});
