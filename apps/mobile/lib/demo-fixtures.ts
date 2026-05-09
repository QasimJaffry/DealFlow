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
    title: "Premium AI brief generated for Fortune launch campaign",
    type: "reminder_set",
    created_at: daysAgo(0.1),
  },
  {
    title: "Whisper transcript attached - strategy call (42m)",
    type: "file_upload",
    created_at: daysAgo(0.3),
  },
  {
    title: "Task created: Finalize premium retainer SOW v4",
    type: "task_created",
    created_at: daysAgo(0.7),
  },
  {
    title: "Stage updated to Proposal Sent",
    type: "status_change",
    created_at: daysAgo(1),
  },
  {
    title: "Call logged - legal redlines and rollout milestones",
    type: "call",
    created_at: daysAgo(1.2),
  },
  {
    title: "AI follow-up draft generated for enterprise buying committee",
    type: "ai_summary",
    created_at: daysAgo(1.5),
  },
  {
    title: "Email sent - revised pricing options (Lite / Growth / Premium)",
    type: "email",
    created_at: daysAgo(2),
  },
  {
    title: "Note added - security review blockers and owner assignments",
    type: "note",
    created_at: daysAgo(3),
  },
  {
    title: "Meeting: executive discovery workshop",
    type: "meeting",
    created_at: daysAgo(4),
  },
  {
    title: "Intro call completed with expansion partner",
    type: "call",
    created_at: daysAgo(6),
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
    company: "Northwind Ventures",
    email: "amina@northwindventures.com",
    phone: "+1 (415) 555-0142",
  },
  {
    id: "2",
    name: "Jordan Lee",
    company: "Riverstone Hospitality Group",
    email: "jordan.lee@riverstonehg.com",
    phone: "+1 (646) 555-0198",
  },
  {
    id: "3",
    name: "Sam Okonkwo",
    company: "Brightline Health Analytics",
    email: "sam.okonkwo@brightlinehealth.ai",
  },
  {
    id: "4",
    name: "Priya Desai",
    company: "Harbor Capital Partners",
    email: "priya.desai@harborcap.com",
    phone: "+44 20 7946 0955",
  },
  {
    id: "5",
    name: "Marcus Chen",
    company: "Vertex Mobility Systems",
    email: "marcus.chen@vertexmobility.com",
  },
  {
    id: "6",
    name: "Elena Vogel",
    company: "Studio Nord Commerce",
    email: "elena@studionord.co",
    phone: "+49 30 2215 4400",
  },
  {
    id: "7",
    name: "Diego Alvarez",
    company: "Crescent Foods International",
    email: "diego.alvarez@crescentfoods.com",
  },
  {
    id: "8",
    name: "Fatima Noor",
    company: "Skyline Education Network",
    email: "fatima.noor@skylineedu.org",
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
    title: "Premium Growth Retainer (12-month)",
    stage: "negotiation",
    priority: "urgent",
    client_id: "1",
  },
  {
    id: "demo-deal-2",
    title: "Executive Content Engine + Podcast Launch",
    stage: "proposal_sent",
    priority: "high",
    client_id: "2",
  },
  {
    id: "demo-deal-3",
    title: "Premium Workshop Series (Quarterly Leadership Labs)",
    stage: "lead",
    priority: "medium",
    client_id: "3",
  },
  {
    id: "demo-deal-4",
    title: "Mobile App MVP + Analytics Instrumentation",
    stage: "contacted",
    priority: "high",
    client_id: "4",
  },
  {
    id: "demo-deal-5",
    title: "Enterprise Support Renewal + SLA Upgrade",
    stage: "proposal_sent",
    priority: "urgent",
    client_id: "5",
  },
  {
    id: "demo-deal-6",
    title: "Data Pipeline Audit and Observability Setup",
    stage: "lead",
    priority: "medium",
    client_id: "6",
  },
  {
    id: "demo-deal-7",
    title: "Executive Advisory Program (6 months)",
    stage: "contacted",
    priority: "medium",
    client_id: "7",
  },
  {
    id: "demo-deal-8",
    title: "Partner Portal Integration + SSO",
    stage: "negotiation",
    priority: "high",
    client_id: "8",
  },
  {
    id: "demo-deal-9",
    title: "Global Summit Activation Package",
    stage: "won",
    priority: "high",
    client_id: "1",
  },
  {
    id: "demo-deal-10",
    title: "Legacy Platform Migration (RFP)",
    stage: "lost",
    priority: "high",
    client_id: "2",
  },
  {
    id: "demo-deal-11",
    title: "Thought Leadership Newsletter Relaunch",
    stage: "lead",
    priority: "medium",
    client_id: "3",
  },
  {
    id: "demo-deal-12",
    title: "Security and Compliance Premium Package",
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
    title: "Send premium retainer SOW v4 for signature",
    status: "todo",
    priority: "urgent",
    due_at: daysAgo(1),
    deal_id: "offline-demo",
  },
  {
    id: "t2",
    title: "Schedule legal + procurement alignment call",
    status: "in_progress",
    priority: "high",
    due_at: null,
    deal_id: "offline-demo",
  },
  {
    id: "t3",
    title: "Upload signed MSA and DPA addendum",
    status: "todo",
    priority: "urgent",
    due_at: daysAgo(1),
    deal_id: "demo-deal-8",
  },
  {
    id: "t4",
    title: "Prepare leadership workshop deck v3",
    status: "in_progress",
    priority: "medium",
    due_at: daysFromNow(2),
    deal_id: "demo-deal-3",
  },
  {
    id: "t5",
    title: "Invoice #2081 - 50% kickoff deposit",
    status: "done",
    priority: "medium",
    due_at: daysAgo(5),
    deal_id: "demo-deal-9",
  },
  {
    id: "t6",
    title: "Benchmark premium tier pricing against 4 competitors",
    status: "todo",
    priority: "medium",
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
    title: "CRM cleanup - merge duplicate enterprise contacts",
    status: "todo",
    priority: "medium",
    due_at: daysAgo(0.5),
    deal_id: null,
  },
  {
    id: "t9",
    title: "Record onboarding walkthrough for premium service team",
    status: "in_progress",
    priority: "high",
    due_at: daysFromNow(1),
    deal_id: "demo-deal-4",
  },
  {
    id: "t10",
    title: "Prepare QBR narrative and KPI snapshots",
    status: "todo",
    priority: "medium",
    due_at: daysFromNow(7),
    deal_id: "demo-deal-5",
  },
  {
    id: "t11",
    title: "Draft statement of work for AI + Whisper pilot",
    status: "todo",
    priority: "high",
    due_at: daysFromNow(3),
    deal_id: "demo-deal-2",
  },
  {
    id: "t12",
    title: "Approve premium onboarding checklist with delivery lead",
    status: "done",
    priority: "medium",
    due_at: daysAgo(2),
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
  name: "Dealflow Advisory Group",
  memberCount: 14,
  yourRole: "Owner" as const,
  plan: "Premium",
};

function buildFixtureActivities(dealTitle: string) {
  return [
    {
      id: "a1",
      type: "note" as const,
      title: "Note",
      body: `Client approved premium scope for "${dealTitle}" with rollout in two waves (US first, then EMEA).`,
      created_at: daysAgo(0.8),
    },
    {
      id: "a2",
      type: "reminder_set" as const,
      title: "Reminder",
      body: "Follow up within 24h after legal redline review to keep procurement timeline on track.",
      created_at: daysAgo(1.1),
    },
    {
      id: "a3",
      type: "file_upload" as const,
      title: "File",
      body: "Uploaded: premium_service_catalog_v2.pdf and implementation_plan.xlsx",
      created_at: daysAgo(1.5),
    },
    {
      id: "a4",
      type: "task_created" as const,
      title: "Task",
      body: "Create timeline with milestone owners from AI action extraction.",
      created_at: daysAgo(1.8),
    },
    {
      id: "a5",
      type: "ai_summary" as const,
      title: "AI summary",
      body: "Whisper transcript summary: budget approved, security review required, go-live target set for next quarter.",
      created_at: daysAgo(2.2),
    },
    {
      id: "a6",
      type: "status_change" as const,
      title: "Stage change",
      body: "Moved forward after stakeholder alignment on premium package and support SLA.",
      created_at: daysAgo(2.7),
    },
    {
      id: "a7",
      type: "call" as const,
      title: "Call",
      body: "45m steering committee call - confirmed decision criteria and launch dependencies.",
      created_at: daysAgo(3.3),
    },
    {
      id: "a8",
      type: "email" as const,
      title: "Email",
      body: "Sent premium package comparison with Lite and Growth alternatives.",
      created_at: daysAgo(3.6),
    },
    {
      id: "a9",
      type: "meeting" as const,
      title: "Meeting",
      body: "Discovery workshop - mapped current-state handoffs and escalation paths.",
      created_at: daysAgo(4.1),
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
      title: "Follow up on legal redlines and procurement checklist",
      due_at: daysFromNow(2),
      status: "pending",
    },
    {
      id: `${dealId}-r2`,
      title: "Send implementation timeline for executive sign-off",
      due_at: daysFromNow(5),
      status: "pending",
    },
    {
      id: `${dealId}-r3`,
      title: "Confirm kickoff date and attendee list",
      due_at: daysFromNow(7),
      status: "sent",
    },
  ];
}

function buildFixtureFiles(dealId: string): FixtureFile[] {
  return [
    {
      id: `${dealId}-f1`,
      file_name: "premium_scope_and_pricing.pdf",
      size_bytes: 384_220,
    },
    {
      id: `${dealId}-f2`,
      file_name: "whisper_transcript_enterprise_call.txt",
      size_bytes: 54_128,
    },
    {
      id: `${dealId}-f3`,
      file_name: "executive_qbr_template.pptx",
      size_bytes: 1_842_900,
    },
    {
      id: `${dealId}-f4`,
      file_name: "security_review_responses.xlsx",
      size_bytes: 226_744,
    },
  ];
}

function buildSampleNote(dealTitle: string) {
  return `Executive team reviewed "${dealTitle}" and selected the Premium package. Procurement requested a final pass on data retention language, while product leadership asked for phased rollout KPIs. Whisper notes indicate strong urgency around reducing onboarding time this quarter.`;
}

function buildAiSummaryPreview(dealTitle: string) {
  return `Summary (${dealTitle})

• Alignment: Buying committee aligned on Premium scope, SLA terms, and launch outcomes.
• Risks: Security questionnaire and legal redlines could delay signature by 3-5 days.
• Decisions: Proceed with revised SOW, schedule technical kickoff, and pre-book enablement sessions.

Suggested next steps: send updated SOW, assign owners to action items extracted from Whisper transcript, and confirm executive checkpoint cadence.`;
}

function buildPendingActionTitles(dealTitle: string): string[] {
  return [
    `Finalize premium scope bullets for "${dealTitle.slice(0, 30)}${dealTitle.length > 30 ? "..." : ""}"`,
    "Book 60m technical kickoff with security and platform leads",
    "Share recap email with pricing options and next-step owners",
    "Create tasks from Whisper transcript action items",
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
