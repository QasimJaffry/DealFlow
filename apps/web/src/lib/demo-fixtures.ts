import {
  DEAL_STAGE_LABELS,
  type ActivityType,
  type DealStage,
  type TaskStatus,
} from "@dealflow/shared";

const MS_DAY = 86_400_000;
const now = () => Date.now();

/** Stable offsets from load time so overdue / due-soon labels stay meaningful. */
function daysAgo(n: number): string {
  return new Date(now() - n * MS_DAY).toISOString();
}

function daysFromNow(n: number): string {
  return new Date(now() + n * MS_DAY).toISOString();
}

export const demoRecentActivity: {
  title: string;
  type: ActivityType;
  created_at: string;
}[] = [
  {
    title: "Reminder: follow up on contract",
    type: "reminder_set",
    created_at: daysAgo(0.3),
  },
  {
    title: "Deck uploaded — Q3 roadmap",
    type: "file_upload",
    created_at: daysAgo(0.6),
  },
  {
    title: "Task created: Send revised SOW",
    type: "task_created",
    created_at: daysAgo(1),
  },
  {
    title: "Stage updated to Negotiation",
    type: "status_change",
    created_at: daysAgo(1.2),
  },
  {
    title: "Call logged — pricing alignment",
    type: "call",
    created_at: daysAgo(2),
  },
  {
    title: "AI follow-up draft generated",
    type: "ai_summary",
    created_at: daysAgo(2.5),
  },
  {
    title: "Email sent — meeting recap",
    type: "email",
    created_at: daysAgo(3),
  },
  {
    title: "Note added",
    type: "note",
    created_at: daysAgo(4),
  },
  {
    title: "Meeting: discovery session",
    type: "meeting",
    created_at: daysAgo(5),
  },
  {
    title: "Intro call completed",
    type: "call",
    created_at: daysAgo(7),
  },
];

export const demoClients: {
  id: string;
  name: string;
  company: string;
  email: string;
  phone?: string;
}[] = [
  {
    id: "1",
    name: "Amina Rahman",
    company: "Northwind Labs",
    email: "amina@example.com",
    phone: "+1 (415) 555-0142",
  },
  {
    id: "2",
    name: "Jordan Lee",
    company: "Riverstone Co.",
    email: "jordan@riverstone.example",
    phone: "+1 (646) 555-0198",
  },
  {
    id: "3",
    name: "Sam Okonkwo",
    company: "Brightline Analytics",
    email: "sam@brightline.example",
  },
  {
    id: "4",
    name: "Priya Desai",
    company: "Harbor & Co.",
    email: "priya@harbor.example",
    phone: "+44 20 7946 0955",
  },
  {
    id: "5",
    name: "Marcus Chen",
    company: "Vertex Mobility",
    email: "marcus@vertex.example",
  },
  {
    id: "6",
    name: "Elena Vogel",
    company: "Studio Nord",
    email: "elena@studionord.example",
    phone: "+49 30 2215 4400",
  },
  {
    id: "7",
    name: "Diego Alvarez",
    company: "Crescent Foods",
    email: "diego@crescent.example",
  },
  {
    id: "8",
    name: "Fatima Noor",
    company: "Skyline Education",
    email: "fatima@skyline.example",
    phone: "+971 4 555 0180",
  },
];

/** Resolve a demo client display name for deal/task labels. */
export function demoClientName(
  clientId: string | null | undefined,
): string | null {
  if (!clientId) return null;
  return demoClients.find((c) => c.id === clientId)?.name ?? null;
}

export const demoDeals: {
  id: string;
  title: string;
  stage: DealStage;
  priority: string;
  client_id: string | null;
}[] = [
  {
    id: "offline-demo",
    title: "Website + brand refresh",
    stage: "negotiation",
    priority: "high",
    client_id: "1",
  },
  {
    id: "demo-deal-2",
    title: "Q2 retainer — content ops",
    stage: "proposal_sent",
    priority: "medium",
    client_id: "2",
  },
  {
    id: "demo-deal-3",
    title: "Workshop series (3 dates)",
    stage: "lead",
    priority: "low",
    client_id: "3",
  },
  {
    id: "demo-deal-4",
    title: "Mobile app MVP scoping",
    stage: "contacted",
    priority: "high",
    client_id: "4",
  },
  {
    id: "demo-deal-5",
    title: "Annual support renewal",
    stage: "proposal_sent",
    priority: "urgent",
    client_id: "5",
  },
  {
    id: "demo-deal-6",
    title: "Data pipeline audit",
    stage: "lead",
    priority: "medium",
    client_id: "6",
  },
  {
    id: "demo-deal-7",
    title: "Executive coaching — 6 mo",
    stage: "contacted",
    priority: "low",
    client_id: "7",
  },
  {
    id: "demo-deal-8",
    title: "Partner portal integration",
    stage: "negotiation",
    priority: "medium",
    client_id: "8",
  },
  {
    id: "demo-deal-9",
    title: "Conference booth + swag",
    stage: "won",
    priority: "medium",
    client_id: "1",
  },
  {
    id: "demo-deal-10",
    title: "Legacy migration (RFP)",
    stage: "lost",
    priority: "high",
    client_id: "2",
  },
  {
    id: "demo-deal-11",
    title: "Newsletter relaunch",
    stage: "lead",
    priority: "low",
    client_id: "3",
  },
  {
    id: "demo-deal-12",
    title: "Security review package",
    stage: "contacted",
    priority: "urgent",
    client_id: "4",
  },
];

export const demoTasks: {
  id: string;
  title: string;
  status: TaskStatus;
  priority: string;
  due_at: string | null;
  deal_id: string | null;
}[] = [
  {
    id: "t1",
    title: "Send revised SOW",
    status: "todo",
    priority: "high",
    due_at: daysAgo(2),
    deal_id: "offline-demo",
  },
  {
    id: "t2",
    title: "Schedule stakeholder call",
    status: "in_progress",
    priority: "medium",
    due_at: null,
    deal_id: "offline-demo",
  },
  {
    id: "t3",
    title: "Upload signed MSA",
    status: "todo",
    priority: "urgent",
    due_at: daysAgo(1),
    deal_id: "demo-deal-8",
  },
  {
    id: "t4",
    title: "Prep workshop deck v2",
    status: "in_progress",
    priority: "medium",
    due_at: daysFromNow(2),
    deal_id: "demo-deal-3",
  },
  {
    id: "t5",
    title: "Invoice #1042 — deposit",
    status: "done",
    priority: "low",
    due_at: daysAgo(5),
    deal_id: "demo-deal-9",
  },
  {
    id: "t6",
    title: "Research competitor pricing",
    status: "todo",
    priority: "low",
    due_at: daysFromNow(5),
    deal_id: "offline-demo",
  },
  {
    id: "t7",
    title: "Cancel dormant trial follow-ups",
    status: "cancelled",
    priority: "low",
    due_at: daysAgo(10),
    deal_id: null,
  },
  {
    id: "t8",
    title: "CRM cleanup — duplicate contacts",
    status: "todo",
    priority: "medium",
    due_at: daysAgo(0.5),
    deal_id: null,
  },
  {
    id: "t9",
    title: "Record Loom for client onboarding",
    status: "in_progress",
    priority: "high",
    due_at: daysFromNow(1),
    deal_id: "demo-deal-4",
  },
  {
    id: "t10",
    title: "Quarterly business review prep",
    status: "todo",
    priority: "medium",
    due_at: daysFromNow(14),
    deal_id: "demo-deal-5",
  },
];

/** Resolve a demo deal title by id for task labels. */
export function demoDealTitle(dealId: string | null | undefined): string | null {
  if (!dealId) return null;
  return demoDeals.find((d) => d.id === dealId)?.title ?? null;
}

/** Matches server dashboard: open deals excluding closed-won / closed-lost. */
export function demoActiveDealsCount(): number {
  return demoDeals.filter((d) => d.stage !== "won" && d.stage !== "lost").length;
}

/** Tasks past due and not terminal — mirrors Supabase dashboard query. */
export function demoOverdueTasksCount(at: Date = new Date()): number {
  return demoTasks.filter((t) => {
    if (!t.due_at) return false;
    if (t.status === "done" || t.status === "cancelled") return false;
    return new Date(t.due_at) < at;
  }).length;
}

/** Open tasks (not done / cancelled) — for headline metrics. */
export function demoOpenTasksCount(): number {
  return demoTasks.filter((t) => t.status !== "done" && t.status !== "cancelled")
    .length;
}

/** AI generations / drafts implied by fixture activity (headline number). */
export function demoAiDraftsThisWeek(): number {
  const n = demoRecentActivity.filter(
    (a) =>
      a.type === "ai_summary" ||
      a.title.toLowerCase().includes("ai ") ||
      a.title.toLowerCase().includes("draft"),
  ).length;
  return Math.max(4, n);
}

export function demoClientsCount(): number {
  return demoClients.length;
}

/** Shown on settings when browsing fixture data without auth. */
export const demoWorkspaceSnapshot = {
  name: "Harbor Studio",
  memberCount: 5,
  yourRole: "Owner" as const,
  plan: "Team",
};

function buildFixtureActivities(dealTitle: string) {
  return [
    {
      id: "a1",
      type: "note" as const,
      title: "Note",
      body: `“${dealTitle}” — client confirmed budget range for phase 1. Follow up with timeline next week.`,
      created_at: daysAgo(1),
    },
    {
      id: "a2",
      type: "reminder_set" as const,
      title: "Reminder",
      body: "Follow up if no reply by Friday — key stakeholder out next week.",
      created_at: daysAgo(1.5),
    },
    {
      id: "a3",
      type: "file_upload" as const,
      title: "File",
      body: "Uploaded: brand_guidelines_v3.pdf (shared folder)",
      created_at: daysAgo(2),
    },
    {
      id: "a4",
      type: "task_created" as const,
      title: "Task",
      body: "Send revised SOW — captured from AI suggestions.",
      created_at: daysAgo(2.2),
    },
    {
      id: "a5",
      type: "ai_summary" as const,
      title: "AI summary",
      body: "Themes: timeline risk on copy, strong buy-in on visual direction, legal review pending.",
      created_at: daysAgo(3),
    },
    {
      id: "a6",
      type: "status_change" as const,
      title: "Stage change",
      body: "Moved to the current stage after alignment on scope.",
      created_at: daysAgo(3.5),
    },
    {
      id: "a7",
      type: "call" as const,
      title: "Call",
      body: "30m sync — discussed phased rollout and handoff; send recap email.",
      created_at: daysAgo(4),
    },
    {
      id: "a8",
      type: "email" as const,
      title: "Email",
      body: "Sent recap + calendar holds for design reviews (Tue/Thu).",
      created_at: daysAgo(4.2),
    },
    {
      id: "a9",
      type: "meeting" as const,
      title: "Meeting",
      body: "Discovery — pain points around handoffs between sales and delivery.",
      created_at: daysAgo(5),
    },
  ];
}

export type FixtureReminder = {
  id: string;
  title: string;
  due_at: string;
  status: "pending" | "sent" | "dismissed";
};

export type FixtureFile = {
  id: string;
  file_name: string;
  size_bytes: number | null;
};

function buildFixtureReminders(dealId: string): FixtureReminder[] {
  return [
    {
      id: `${dealId}-r1`,
      title: "Follow up on open questions from last sync",
      due_at: daysFromNow(2),
      status: "pending",
    },
    {
      id: `${dealId}-r2`,
      title: "Send proposed timeline for sign-off",
      due_at: daysFromNow(5),
      status: "pending",
    },
  ];
}

function buildFixtureFiles(dealId: string): FixtureFile[] {
  return [
    {
      id: `${dealId}-f1`,
      file_name: "proposal_outline.pdf",
      size_bytes: 182_400,
    },
    {
      id: `${dealId}-f2`,
      file_name: "requirements_notes.md",
      size_bytes: 8420,
    },
    {
      id: `${dealId}-f3`,
      file_name: "reference_creative.zip",
      size_bytes: 2_401_200,
    },
  ];
}

function buildSampleNote(dealTitle: string) {
  return `Met with stakeholders on “${dealTitle}”. Budget band confirmed for phase 1; legal asked for MSA tweaks before execution. Design wants one more review cycle — target handoff end of month.`;
}

function buildAiSummaryPreview(dealTitle: string) {
  return `Summary (${dealTitle})

• Alignment: Scope and success metrics are clear; stakeholder buy-in is strong.
• Risks: Copy and asset delivery could slip by ~1 week — flag dependencies early.
• Decisions: Proceed with revised SOW; schedule design review blocks Tue/Thu.

Suggested next steps: send updated SOW, confirm review slots, share recap email to extended team.`;
}

function buildPendingActionTitles(dealTitle: string): string[] {
  return [
    `Finalize scope bullets for “${dealTitle.slice(0, 32)}${dealTitle.length > 32 ? "…" : ""}”`,
    "Book 90m design review with brand + engineering",
    "Share recap email with calendar holds",
  ];
}

/** Full fixture payload for any seeded deal id, or null if unknown. */
export function demoDealDetailForId(id: string) {
  const d = demoDeals.find((x) => x.id === id);
  if (!d) return null;
  return {
    ...d,
    stageLabel: DEAL_STAGE_LABELS[d.stage],
    clientName: demoClientName(d.client_id) ?? "",
    activities: buildFixtureActivities(d.title),
    reminders: buildFixtureReminders(d.id),
    files: buildFixtureFiles(d.id),
    sampleNote: buildSampleNote(d.title),
    aiSummaryPreview: buildAiSummaryPreview(d.title),
    pendingActionTitles: buildPendingActionTitles(d.title),
  };
}
