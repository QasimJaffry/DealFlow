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
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCallback, useEffect, useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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

const STAGE_META: Record<DealStage, { bg: string; border: string; text: string; dot: string }> = {
  lead:          { bg: "#EFF6FF", border: "#BFDBFE", text: "#1D4ED8", dot: "#2563EB" },
  contacted:     { bg: "#F0FDF4", border: "#BBF7D0", text: "#15803D", dot: "#16A34A" },
  proposal_sent: { bg: "#FFFBEB", border: "#FDE68A", text: "#B45309", dot: "#D97706" },
  negotiation:   { bg: "#FFF7ED", border: "#FED7AA", text: "#C2410C", dot: "#EA580C" },
  won:           { bg: "#F0FDF4", border: "#BBF7D0", text: "#15803D", dot: "#16A34A" },
  lost:          { bg: "#F9FAFB", border: "#E5E7EB", text: "#6B7280", dot: "#9CA3AF" },
};

const PRIORITY_META: Record<string, { color: string; bg: string }> = {
  high:   { color: "#DC2626", bg: "#FEF2F2" },
  medium: { color: "#D97706", bg: "#FFFBEB" },
  low:    { color: "#64748B", bg: "#F8FAFC" },
};

const ACTIVITY_ICONS: Record<string, { name: string; color: string; bg: string }> = {
  note:          { name: "document-text", color: "#0F766E", bg: "#CCFBF1" },
  status_change: { name: "git-branch", color: "#7C3AED", bg: "#EDE9FE" },
  ai_summary:    { name: "sparkles", color: "#2563EB", bg: "#DBEAFE" },
  reminder_set:  { name: "alarm", color: "#D97706", bg: "#FEF3C7" },
  file_upload:   { name: "attach", color: "#0891B2", bg: "#E0F2FE" },
  task_created:  { name: "checkbox", color: "#16A34A", bg: "#DCFCE7" },
};

function getActivityIcon(type: string) {
  return ACTIVITY_ICONS[type] ?? { name: "ellipse", color: "#94A3B8", bg: "#F1F5F9" };
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function DealDetailScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = String(rawId ?? "");
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
  const [pendingActions, setPendingActions] = useState<ExtractedAction[] | null>(null);
  const [selectedActionIdx, setSelectedActionIdx] = useState<Set<number>>(() => new Set());
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderDue, setReminderDue] = useState("");
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !id) { setLoading(false); return; }
    setLoading(true);
    const { data: d, error } = await supabase.from("deals").select("*").eq("id", id).maybeSingle();
    if (error || !d) { setDeal(null); setLoading(false); return; }
    setDeal(d as DealRow);
    if (d.client_id) {
      const { data: c } = await supabase.from("clients").select("name").eq("id", d.client_id).maybeSingle();
      setClientName(c?.name ?? null);
    } else {
      setClientName(null);
    }
    const { data: acts } = await supabase
      .from("activities").select("id, type, title, body, created_at")
      .eq("deal_id", id).order("created_at", { ascending: false });
    setActivities((acts ?? []) as ActivityRow[]);
    const { data: rem } = await supabase
      .from("reminders").select("id, title, due_at, status")
      .eq("deal_id", id).order("due_at", { ascending: true });
    setReminders((rem ?? []) as ReminderRow[]);
    const { data: fil } = await supabase
      .from("files").select("id, file_name, storage_path, created_at, size_bytes")
      .eq("deal_id", id).order("created_at", { ascending: false });
    setFiles((fil ?? []) as FileRow[]);
    setLoading(false);
  }, [id, supabase]);

  useEffect(() => {
    if (offline) { setLoading(false); return; }
    void load();
  }, [load, offline]);

  async function addNote() {
    if (!supabase || !deal || !note.trim()) return;
    setBusy("note");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("activities").insert({
      workspace_id: deal.workspace_id, deal_id: deal.id, actor_id: user.id,
      type: "note", title: "Note", body: note.trim(),
    });
    await supabase.from("deals").update({ last_activity_at: new Date().toISOString() }).eq("id", deal.id);
    setNote("");
    setBusy(null);
    await load();
  }

  async function updateStage(stage: DealStage) {
    if (!supabase || !deal) return;
    setBusy("stage");
    await supabase.from("deals").update({ stage, updated_at: new Date().toISOString() }).eq("id", deal.id);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id, deal_id: deal.id, actor_id: user.id,
        type: "status_change", title: "Stage updated",
        body: `Stage → ${DEAL_STAGE_LABELS[stage]}`, metadata: { stage },
      });
    }
    setBusy(null);
    await load();
  }

  async function updatePriority(priority: string) {
    if (!supabase || !deal) return;
    setBusy("priority");
    await supabase.from("deals").update({ priority, updated_at: new Date().toISOString() }).eq("id", deal.id);
    setBusy(null);
    await load();
  }

  async function addReminder() {
    if (!supabase || !deal || !reminderTitle.trim() || !reminderDue) return;
    setBusy("reminder");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("reminders").insert({
      workspace_id: deal.workspace_id, deal_id: deal.id, user_id: user.id,
      title: reminderTitle.trim(), due_at: new Date(reminderDue).toISOString(),
      status: "pending", channel: "in_app",
    });
    await supabase.from("activities").insert({
      workspace_id: deal.workspace_id, deal_id: deal.id, actor_id: user.id,
      type: "reminder_set", title: "Reminder set", body: reminderTitle.trim(),
    });
    setReminderTitle(""); setReminderDue(""); setBusy(null);
    await load();
  }

  async function uploadFile() {
    if (!supabase || !deal) return;
    const result = await DocumentPicker.getDocumentAsync({ type: "*/*", copyToCacheDirectory: true });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setBusy("file");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setBusy(null); return; }
    const path = `${deal.workspace_id}/${deal.id}/${Date.now()}-${asset.name.replace(/[^\w.-]+/g, "_")}`;
    try {
      const res = await fetch(asset.uri);
      const blob = await res.blob();
      const { error: upErr } = await supabase.storage.from("dealflow-files").upload(path, blob, {
        contentType: asset.mimeType ?? "application/octet-stream", upsert: false,
      });
      if (upErr) { setUploadMsg(`Upload failed: ${upErr.message}`); setBusy(null); return; }
      setUploadMsg(null);
      await supabase.from("files").insert({
        workspace_id: deal.workspace_id, deal_id: deal.id, uploaded_by: user.id,
        file_name: asset.name, mime_type: asset.mimeType ?? null,
        storage_path: path, size_bytes: asset.size ?? null,
      });
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id, deal_id: deal.id, actor_id: user.id,
        type: "file_upload", title: "File uploaded", body: asset.name, metadata: { path },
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
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const ws = await getWorkspaceId(supabase);
    const toCreate = pendingActions.filter((_, i) => selectedActionIdx.has(i));
    for (const a of toCreate) {
      await supabase.from("tasks").insert({
        workspace_id: ws ?? deal.workspace_id, deal_id: deal.id, created_by: user.id,
        assignee_id: user.id, title: a.title.slice(0, 500),
        description: a.dueHint ? `Hint: ${a.dueHint}` : null, status: "todo", priority: "medium",
      });
    }
    if (toCreate.length) {
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id, deal_id: deal.id, actor_id: user.id,
        type: "task_created", title: "Tasks from AI",
        body: `Created ${toCreate.length} task(s) from extracted actions.`,
      });
    }
    setPendingActions(null); setSelectedActionIdx(new Set()); setBusy(null);
    await load();
  }

  async function runAi(kind: "summary" | "actions" | "follow-up") {
    if (!supabase || !deal || !note.trim()) { setAiPanel("Add note text first."); return; }
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) { Alert.alert("Session", "Sign in again to use AI."); return; }
    setBusy(kind); setAiPanel(null);
    if (kind !== "actions") setPendingActions(null);
    const payload = { rawText: note.trim(), dealTitle: deal.title, clientName: clientName ?? undefined, stage: DEAL_STAGE_LABELS[deal.stage] };
    try {
      const path = kind === "summary" ? ("/api/ai/summary" as const) : kind === "actions" ? ("/api/ai/actions" as const) : ("/api/ai/follow-up" as const);
      const body = kind === "follow-up" ? { rawText: note.trim(), tone: "professional" as const } : kind === "actions" ? { rawText: note.trim(), context: deal.title } : payload;
      const res = await postAi(path, token, body as Record<string, unknown>);
      const json = (await res.json()) as Record<string, unknown>;
      if (!res.ok) throw new Error(String(json.error ?? "AI request failed"));
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      let textOut = "";
      if (kind === "summary") {
        textOut = `${json.concise as string}\n\n${json.detailed as string}`;
      } else if (kind === "actions") {
        textOut = JSON.stringify(json, null, 2);
        const actions = json.actions as ExtractedAction[] | undefined;
        if (actions?.length) { setPendingActions(actions); setSelectedActionIdx(new Set(actions.map((_, i) => i))); }
      } else {
        textOut = json.draft as string;
      }
      const kindKey = kind === "follow-up" ? "follow_up" : kind === "actions" ? "actions" : "summary";
      await supabase.from("ai_generations").insert({
        workspace_id: deal.workspace_id, deal_id: deal.id, kind: kindKey,
        provider: typeof json.provider === "string" ? json.provider : "openrouter", model: typeof json.model === "string" ? json.model : null, input_snapshot: payload as Record<string, unknown>,
        output_text: textOut, output_json: kind === "actions" ? json : null, status: "completed",
      });
      await supabase.from("activities").insert({
        workspace_id: deal.workspace_id, deal_id: deal.id, actor_id: user.id, type: "ai_summary",
        title: kind === "summary" ? "AI summary" : kind === "actions" ? "AI action extraction" : "AI follow-up draft",
        body: textOut.slice(0, 20000), metadata: { kind },
      });
      setAiPanel(textOut);
    } catch (e) {
      setAiPanel(e instanceof Error ? e.message : "Something went wrong. Your note was not changed.");
    } finally {
      setBusy(null);
    }
  }

  async function transcribeAudioToNote() {
    if (!supabase) return;
    const result = await DocumentPicker.getDocumentAsync({ type: ["audio/*"], copyToCacheDirectory: true, multiple: false });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) { Alert.alert("Session", "Sign in again to transcribe audio."); return; }
    setBusy("transcribe");
    try {
      const res = await fetch(asset.uri);
      const blob = await res.blob();
      const bytes = await blob.arrayBuffer();
      const audioBase64 = arrayBufferToBase64(bytes);
      const apiRes = await postAi("/api/ai/transcribe", token, { audioBase64, mimeType: asset.mimeType ?? blob.type ?? "audio/webm" });
      const json = (await apiRes.json()) as { text?: string; error?: string };
      if (!apiRes.ok) throw new Error(json.error ?? "Transcription failed");
      if (!json.text?.trim()) throw new Error("No speech detected.");
      setNote((prev) => { const spacer = prev.trim() ? "\n\n" : ""; return `${prev}${spacer}${json.text!.trim()}`; });
      setAiPanel(`Transcribed ${asset.name}`);
    } catch (e) {
      Alert.alert("Transcription failed", e instanceof Error ? e.message : "Could not transcribe this file.");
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
          <Pressable onPress={() => router.back()} style={{ marginTop: 12 }}>
            <Text style={styles.linkTxt}>← Back</Text>
          </Pressable>
        </View>
      );
    }
    const stageMeta = STAGE_META[fx.stage];
    return (
      <KeyboardAvoidingView style={styles.kav} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 48 }}>
          <View style={[styles.hero, { paddingTop: 16 + insets.top }]}>
            <Pressable style={styles.backRow} onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={18} color="rgba(255,255,255,0.7)" />
              <Text style={styles.backTxt}>Deals</Text>
            </Pressable>
            {fx.clientName && <Text style={styles.heroEyebrow}>{fx.clientName}</Text>}
            <Text style={styles.heroTitle} numberOfLines={3}>{fx.title}</Text>
            <View style={styles.heroBadges}>
              <View style={[styles.stageBadge, { backgroundColor: stageMeta.dot + "33", borderColor: stageMeta.dot + "66" }]}>
                <View style={[styles.stageBadgeDot, { backgroundColor: stageMeta.dot }]} />
                <Text style={[styles.stageBadgeTxt, { color: stageMeta.dot === "#9CA3AF" ? "rgba(255,255,255,0.5)" : "#fff" }]}>
                  {DEAL_STAGE_LABELS[fx.stage]}
                </Text>
              </View>
              <View style={[styles.priorityBadge, { borderColor: "rgba(255,255,255,0.2)" }]}>
                <Text style={styles.priorityBadgeTxt}>{fx.priority}</Text>
              </View>
            </View>
          </View>
          <View style={styles.body}>
            <View style={styles.demoBanner}>
              <Ionicons name="eye-outline" size={14} color="#D97706" />
              <Text style={styles.demoBannerTxt}>Workspace preview mode</Text>
            </View>
            <SectionHeader icon="document-text" label="Sample note" />
            <View style={styles.noteBox}>
              <Text style={styles.noteBoxTxt}>{fx.sampleNote}</Text>
            </View>
            <SectionHeader icon="sparkles" label="AI preview" color="#7C3AED" />
            <View style={[styles.noteBox, styles.aiNoteBox]}>
              <Text style={styles.noteBoxTxt}>{fx.aiSummaryPreview}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
        <Ionicons name="warning-outline" size={36} color={colors.muted} style={{ marginBottom: 8 }} />
        <Text style={styles.muted}>Deal not found or inaccessible.</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 12 }}>
          <Text style={styles.linkTxt}>← Back to deals</Text>
        </Pressable>
      </View>
    );
  }

  const stageMeta = STAGE_META[deal.stage];
  const priorityMeta = PRIORITY_META[deal.priority] ?? PRIORITY_META.medium;

  return (
    <KeyboardAvoidingView style={styles.kav} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">

        {/* Hero */}
        <View style={[styles.hero, { paddingTop: 16 + insets.top }]}>
          <Pressable style={styles.backRow} onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={18} color="rgba(255,255,255,0.7)" />
            <Text style={styles.backTxt}>Deals</Text>
          </Pressable>
          {clientName && <Text style={styles.heroEyebrow}>{clientName}</Text>}
          <Text style={styles.heroTitle} numberOfLines={3}>{deal.title}</Text>
          <View style={styles.heroBadges}>
            <View style={[styles.stageBadge, { backgroundColor: stageMeta.dot + "33", borderColor: stageMeta.dot + "66" }]}>
              <View style={[styles.stageBadgeDot, { backgroundColor: stageMeta.dot }]} />
              <Text style={styles.stageBadgeTxt}>{DEAL_STAGE_LABELS[deal.stage]}</Text>
            </View>
            <View style={[styles.priorityBadge, { borderColor: priorityMeta.color + "55" }]}>
              <View style={[styles.stageBadgeDot, { backgroundColor: priorityMeta.color }]} />
              <Text style={[styles.priorityBadgeTxt, { color: priorityMeta.color === "#64748B" ? "rgba(255,255,255,0.5)" : "#fff" }]}>{deal.priority}</Text>
            </View>
          </View>
        </View>

        <View style={styles.body}>

          {/* Stage selector */}
          <SectionHeader icon="git-branch" label="Stage" />
          <View style={styles.chipRow}>
            {DEAL_STAGES.map((s) => {
              const m = STAGE_META[s];
              const active = deal.stage === s;
              return (
                <Pressable
                  key={s}
                  style={[styles.stageChip, active && { backgroundColor: m.bg, borderColor: m.border }]}
                  onPress={() => void updateStage(s)}
                  disabled={!!busy}
                >
                  <View style={[styles.chipDot, { backgroundColor: active ? m.dot : "#CBD5E1" }]} />
                  <Text style={[styles.stageChipTxt, active && { color: m.text, fontWeight: "700" }]}>
                    {DEAL_STAGE_LABELS[s]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Priority selector */}
          <SectionHeader icon="flag" label="Priority" />
          <View style={styles.chipRow}>
            {PRIORITIES.map((p) => {
              const m = PRIORITY_META[p] ?? PRIORITY_META.medium;
              const active = deal.priority === p;
              return (
                <Pressable
                  key={p}
                  style={[styles.stageChip, active && { backgroundColor: m.bg, borderColor: m.color + "55" }]}
                  onPress={() => void updatePriority(p)}
                  disabled={!!busy}
                >
                  <View style={[styles.chipDot, { backgroundColor: active ? m.color : "#CBD5E1" }]} />
                  <Text style={[styles.stageChipTxt, active && { color: m.color, fontWeight: "700" }]}>{p}</Text>
                </Pressable>
              );
            })}
          </View>

          {/* Note card */}
          <SectionHeader icon="document-text" label="Add note" />
          <View style={styles.noteCard}>
            <Pressable
              style={[styles.transcribeBtn, !!busy && styles.disabledOp]}
              disabled={!!busy}
              onPress={() => void transcribeAudioToNote()}
            >
              <Ionicons name="mic" size={15} color="#0891B2" />
              <Text style={styles.transcribeTxt}>
                {busy === "transcribe" ? "Transcribing…" : "Transcribe audio file"}
              </Text>
            </Pressable>
            <TextInput
              style={styles.textarea}
              multiline
              value={note}
              onChangeText={setNote}
              placeholder="Executive recap: premium scope approved, legal feedback pending..."
              placeholderTextColor={colors.muted}
              textAlignVertical="top"
            />
            {note.length > 0 && (
              <Text style={styles.wordCount}>{note.trim().split(/\s+/).filter(Boolean).length} words</Text>
            )}
            <Pressable
              style={[styles.saveNoteBtn, (!note.trim() || !!busy) && styles.disabledOp]}
              disabled={!!busy || !note.trim()}
              onPress={() => void addNote()}
            >
              <Ionicons name={busy === "note" ? "hourglass-outline" : "checkmark-circle"} size={18} color="#fff" />
              <Text style={styles.saveNoteBtnTxt}>{busy === "note" ? "Saving…" : "Save to timeline"}</Text>
            </Pressable>
          </View>

          {/* AI tools */}
          <SectionHeader icon="sparkles" label="AI tools" color="#7C3AED" />
          <View style={styles.aiRow}>
            <Pressable
              style={[styles.aiBtn, styles.aiBtnTeal, !!busy && styles.disabledOp]}
              disabled={!!busy}
              onPress={() => void runAi("summary")}
            >
              <Ionicons name="flash" size={14} color="#fff" />
              <Text style={styles.aiBtnTxt}>{busy === "summary" ? "Running…" : "Summary"}</Text>
            </Pressable>
            <Pressable
              style={[styles.aiBtn, styles.aiBtnBlue, !!busy && styles.disabledOp]}
              disabled={!!busy}
              onPress={() => void runAi("actions")}
            >
              <Ionicons name="list" size={14} color="#fff" />
              <Text style={styles.aiBtnTxt}>{busy === "actions" ? "Running…" : "Extract actions"}</Text>
            </Pressable>
            <Pressable
              style={[styles.aiBtn, styles.aiBtnPurple, !!busy && styles.disabledOp]}
              disabled={!!busy}
              onPress={() => void runAi("follow-up")}
            >
              <Ionicons name="mail" size={14} color="#fff" />
              <Text style={styles.aiBtnTxt}>{busy === "follow-up" ? "Running…" : "Follow-up"}</Text>
            </Pressable>
          </View>

          {/* AI output */}
          {aiPanel ? (
            <View style={styles.aiOut}>
              <View style={styles.aiOutHeader}>
                <View style={styles.aiOutIconWrap}>
                  <Ionicons name="sparkles" size={16} color="#7C3AED" />
                </View>
                <Text style={styles.aiOutTitle}>AI output</Text>
                <Pressable onPress={() => setAiPanel(null)}>
                  <Ionicons name="close-circle" size={18} color="#CBD5E1" />
                </Pressable>
              </View>
              <Text style={styles.aiOutBody}>{aiPanel}</Text>
            </View>
          ) : null}

          {/* Pending actions approval */}
          {pendingActions && pendingActions.length > 0 ? (
            <View style={styles.approveCard}>
              <View style={styles.approveHeader}>
                <Ionicons name="checkbox" size={16} color="#16A34A" />
                <Text style={styles.approveTitle}>Approve tasks from AI</Text>
              </View>
              {pendingActions.map((a, i) => (
                <Pressable
                  key={i}
                  style={styles.checkRow}
                  onPress={() => {
                    setSelectedActionIdx((prev) => {
                      const n = new Set(prev);
                      if (n.has(i)) n.delete(i); else n.add(i);
                      return n;
                    });
                  }}
                >
                  <View style={[styles.checkbox, selectedActionIdx.has(i) && styles.checkboxOn]}>
                    {selectedActionIdx.has(i) && <Ionicons name="checkmark" size={12} color="#fff" />}
                  </View>
                  <Text style={styles.checkTitle}>{a.title}</Text>
                </Pressable>
              ))}
              <Pressable
                style={[styles.createTasksBtn, selectedActionIdx.size === 0 && styles.disabledOp]}
                disabled={!!busy || selectedActionIdx.size === 0}
                onPress={() => void createTasksFromActions()}
              >
                <Ionicons name="add-circle" size={16} color="#fff" />
                <Text style={styles.createTasksBtnTxt}>
                  {busy === "tasks" ? "Creating…" : `Create ${selectedActionIdx.size} task${selectedActionIdx.size !== 1 ? "s" : ""}`}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {/* Reminders */}
          <SectionHeader icon="alarm" label="Reminders" color="#D97706" />
          <View style={styles.formCard}>
            <TextInput
              style={styles.formInput}
              placeholder="Reminder: follow up on security questionnaire"
              placeholderTextColor={colors.muted}
              value={reminderTitle}
              onChangeText={setReminderTitle}
            />
            <TextInput
              style={styles.formInput}
              placeholder="Due date (ISO, e.g. 2025-12-31T09:00)"
              placeholderTextColor={colors.muted}
              value={reminderDue}
              onChangeText={setReminderDue}
              autoCapitalize="none"
            />
            <Pressable
              style={[styles.addReminderBtn, (!reminderTitle.trim() || !reminderDue || !!busy) && styles.disabledOp]}
              onPress={() => void addReminder()}
              disabled={!!busy || !reminderTitle.trim() || !reminderDue}
            >
              <Ionicons name="add" size={16} color="#fff" />
              <Text style={styles.addReminderBtnTxt}>{busy === "reminder" ? "Adding…" : "Add reminder"}</Text>
            </Pressable>
          </View>
          {reminders.length > 0 && (
            <View style={styles.listCard}>
              {reminders.map((r, i) => (
                <View key={r.id} style={[styles.listRow, i > 0 && styles.listRowBorder]}>
                  <View style={[styles.listIcon, { backgroundColor: "#FEF3C7" }]}>
                    <Ionicons name="alarm" size={14} color="#D97706" />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.listRowTitle} numberOfLines={1}>{r.title}</Text>
                    <Text style={styles.listRowMeta}>{new Date(r.due_at).toLocaleString()}</Text>
                  </View>
                  <View style={[styles.statusPill, r.status === "done" && styles.statusPillDone]}>
                    <Text style={[styles.statusPillTxt, r.status === "done" && styles.statusPillTxtDone]}>{r.status}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Files */}
          <SectionHeader icon="attach" label="Files" color="#0891B2" />
          {uploadMsg ? (
            <View style={styles.errCard}>
              <Ionicons name="alert-circle-outline" size={14} color={colors.danger} />
              <Text style={styles.errTxt}>{uploadMsg}</Text>
            </View>
          ) : null}
          <Pressable
            style={[styles.uploadBtn, !!busy && styles.disabledOp]}
            onPress={() => void uploadFile()}
            disabled={!!busy}
          >
            <Ionicons name="cloud-upload-outline" size={17} color="#0891B2" />
            <Text style={styles.uploadBtnTxt}>{busy === "file" ? "Uploading…" : "Pick file to upload"}</Text>
          </Pressable>
          {files.length > 0 && (
            <View style={styles.listCard}>
              {files.map((f, i) => (
                <View key={f.id} style={[styles.listRow, i > 0 && styles.listRowBorder]}>
                  <View style={[styles.listIcon, { backgroundColor: "#E0F2FE" }]}>
                    <Ionicons name="document-outline" size={14} color="#0891B2" />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.listRowTitle} numberOfLines={1}>{f.file_name}</Text>
                    {f.size_bytes != null && (
                      <Text style={styles.listRowMeta}>{(f.size_bytes / 1024).toFixed(1)} KB</Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Activity timeline */}
          <SectionHeader icon="time" label="Activity" />
          {activities.length === 0 && (
            <View style={styles.emptyActivity}>
              <Ionicons name="time-outline" size={28} color={colors.muted + "55"} />
              <Text style={styles.emptyActivityTxt}>No activity yet</Text>
            </View>
          )}
          {activities.map((a, i) => {
            const icon = getActivityIcon(a.type);
            return (
              <View key={a.id} style={styles.timelineRow}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineIcon, { backgroundColor: icon.bg }]}>
                    <Ionicons name={icon.name as any} size={14} color={icon.color} />
                  </View>
                  {i < activities.length - 1 && <View style={styles.timelineLine} />}
                </View>
                <View style={styles.timelineContent}>
                  <View style={styles.timelineHead}>
                    <Text style={styles.timelineTitle}>{a.title}</Text>
                    <Text style={styles.timelineDate}>{timeAgo(a.created_at)}</Text>
                  </View>
                  {a.body ? <Text style={styles.timelineBody} numberOfLines={4}>{a.body}</Text> : null}
                </View>
              </View>
            );
          })}

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SectionHeader({ icon, label, color = colors.accent }: { icon: string; label: string; color?: string }) {
  return (
    <View style={sectionHeaderStyles.row}>
      <View style={[sectionHeaderStyles.iconWrap, { backgroundColor: color + "18" }]}>
        <Ionicons name={icon as any} size={14} color={color} />
      </View>
      <Text style={sectionHeaderStyles.label}>{label}</Text>
    </View>
  );
}

const sectionHeaderStyles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 24, marginBottom: 10 },
  iconWrap: { width: 26, height: 26, borderRadius: 8, justifyContent: "center", alignItems: "center" },
  label: { fontSize: 13, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.6, color: colors.ink },
});

const styles = StyleSheet.create({
  kav: { flex: 1, backgroundColor: "#F4F4F5" },
  scroll: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "#F4F4F5" },
  muted: { color: colors.muted, textAlign: "center", fontSize: 15 },
  linkTxt: { color: colors.accent, fontWeight: "600", fontSize: 15 },

  hero: {
    backgroundColor: "#0F172A",
    paddingHorizontal: 20,
    paddingBottom: 28,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 12,
  },
  backRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 16 },
  backTxt: { fontSize: 14, color: "rgba(255,255,255,0.6)", fontWeight: "600" },
  heroEyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 1.2, color: "rgba(255,255,255,0.4)", textTransform: "uppercase", marginBottom: 4 },
  heroTitle: { fontSize: 26, fontWeight: "800", color: "#fff", letterSpacing: -0.7, lineHeight: 32, marginBottom: 14 },
  heroBadges: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  stageBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5,
  },
  stageBadgeDot: { width: 6, height: 6, borderRadius: 99 },
  stageBadgeTxt: { fontSize: 12, fontWeight: "700", color: "#fff" },
  priorityBadge: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderWidth: 1, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  priorityBadgeTxt: { fontSize: 12, fontWeight: "700" },

  body: { padding: 20 },

  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  stageChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 99, borderWidth: 1.5, borderColor: colors.border,
    backgroundColor: "#fff",
  },
  chipDot: { width: 6, height: 6, borderRadius: 99 },
  stageChipTxt: { fontSize: 13, color: colors.muted, fontWeight: "500" },

  noteCard: {
    backgroundColor: "#fff", borderRadius: 18, padding: 16, gap: 0,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  transcribeBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1.5, borderColor: "#BAE6FD", borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 9, marginBottom: 12,
    backgroundColor: "#F0F9FF",
  },
  transcribeTxt: { fontSize: 13, color: "#0891B2", fontWeight: "600" },
  textarea: {
    minHeight: 130, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14,
    padding: 14, fontSize: 15, color: colors.ink, backgroundColor: "#FAFAFA",
    marginBottom: 6,
  },
  wordCount: { fontSize: 12, color: colors.muted, fontWeight: "500", textAlign: "right", marginBottom: 10 },
  saveNoteBtn: {
    backgroundColor: colors.accent, borderRadius: 14, paddingVertical: 14,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    shadowColor: colors.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 5,
    marginTop: 4,
  },
  saveNoteBtnTxt: { color: "#fff", fontWeight: "700", fontSize: 15 },

  aiRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  aiBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 99,
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3,
  },
  aiBtnTeal: { backgroundColor: "#0F766E", shadowColor: "#0F766E" },
  aiBtnBlue: { backgroundColor: "#2563EB", shadowColor: "#2563EB" },
  aiBtnPurple: { backgroundColor: "#7C3AED", shadowColor: "#7C3AED" },
  aiBtnTxt: { color: "#fff", fontWeight: "700", fontSize: 13 },

  aiOut: {
    marginTop: 12, borderRadius: 18, borderWidth: 1.5, borderColor: "#DDD6FE",
    backgroundColor: "#FAF5FF", padding: 16,
  },
  aiOutHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  aiOutIconWrap: { width: 28, height: 28, borderRadius: 9, backgroundColor: "#EDE9FE", justifyContent: "center", alignItems: "center" },
  aiOutTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: "#7C3AED" },
  aiOutBody: { fontSize: 14, color: colors.ink, lineHeight: 22 },

  approveCard: {
    marginTop: 12, backgroundColor: "#fff", borderRadius: 18, padding: 16,
    borderWidth: 1.5, borderColor: "#BBF7D0",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  approveHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  approveTitle: { fontSize: 14, fontWeight: "700", color: "#15803D" },
  checkRow: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 6 },
  checkbox: {
    width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: colors.border,
    justifyContent: "center", alignItems: "center", backgroundColor: "#F8FAFC",
  },
  checkboxOn: { backgroundColor: "#16A34A", borderColor: "#16A34A" },
  checkTitle: { flex: 1, fontSize: 14, color: colors.ink, lineHeight: 20 },
  createTasksBtn: {
    marginTop: 12, backgroundColor: "#16A34A", borderRadius: 12, paddingVertical: 12,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
  },
  createTasksBtnTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },

  formCard: {
    backgroundColor: "#fff", borderRadius: 18, padding: 16, gap: 10,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
  },
  formInput: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: 12,
    paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, color: colors.ink, backgroundColor: "#F8FAFC",
  },
  addReminderBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    backgroundColor: "#D97706", borderRadius: 12, paddingVertical: 12,
  },
  addReminderBtnTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },

  listCard: {
    marginTop: 8, backgroundColor: "#fff", borderRadius: 18,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 10, elevation: 3,
    overflow: "hidden",
  },
  listRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  listRowBorder: { borderTopWidth: 1, borderTopColor: "#F1F5F9" },
  listIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: "center", alignItems: "center", flexShrink: 0 },
  listRowTitle: { fontSize: 14, fontWeight: "600", color: colors.ink },
  listRowMeta: { fontSize: 12, color: colors.muted, fontWeight: "500", marginTop: 1 },
  statusPill: {
    paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99,
    backgroundColor: "#F1F5F9",
  },
  statusPillDone: { backgroundColor: "#DCFCE7" },
  statusPillTxt: { fontSize: 11, fontWeight: "700", color: colors.muted },
  statusPillTxtDone: { color: "#16A34A" },

  uploadBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    borderWidth: 1.5, borderColor: "#BAE6FD", borderRadius: 14, paddingVertical: 13,
    backgroundColor: "#F0F9FF",
  },
  uploadBtnTxt: { fontSize: 14, color: "#0891B2", fontWeight: "700" },

  errCard: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#FEF2F2", borderRadius: 12, padding: 10, marginBottom: 8,
  },
  errTxt: { color: colors.danger, fontSize: 13, flex: 1 },

  emptyActivity: { paddingTop: 24, alignItems: "center", gap: 8 },
  emptyActivityTxt: { color: colors.muted, fontSize: 14, fontWeight: "500" },

  timelineRow: { flexDirection: "row", gap: 12, marginBottom: 0 },
  timelineLeft: { alignItems: "center", width: 36 },
  timelineIcon: { width: 36, height: 36, borderRadius: 11, justifyContent: "center", alignItems: "center", flexShrink: 0 },
  timelineLine: { flex: 1, width: 2, backgroundColor: "#F1F5F9", marginTop: 4, minHeight: 12 },
  timelineContent: { flex: 1, paddingBottom: 16, minWidth: 0 },
  timelineHead: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 4 },
  timelineTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: colors.ink, lineHeight: 18 },
  timelineDate: { fontSize: 11, color: colors.muted, fontWeight: "500", flexShrink: 0, marginTop: 2 },
  timelineBody: { fontSize: 13, color: colors.muted, lineHeight: 20 },

  noteBox: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: colors.border, marginBottom: 12,
  },
  aiNoteBox: { borderColor: "#DDD6FE", backgroundColor: "#FAF5FF" },
  noteBoxTxt: { fontSize: 14, color: colors.ink, lineHeight: 22 },

  demoBanner: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#FEF3C7", borderRadius: 12, padding: 10, marginBottom: 4,
  },
  demoBannerTxt: { fontSize: 13, color: "#92400E", fontWeight: "600" },

  disabledOp: { opacity: 0.5 },
});
