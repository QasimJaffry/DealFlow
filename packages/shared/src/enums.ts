export const DEAL_STAGES = [
  "lead",
  "contacted",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
] as const;
export type DealStage = (typeof DEAL_STAGES)[number];

export const DEAL_STAGE_LABELS: Record<DealStage, string> = {
  lead: "Lead",
  contacted: "Contacted",
  proposal_sent: "Proposal Sent",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

export const DEAL_STATUSES = ["open", "archived"] as const;
export type DealStatus = (typeof DEAL_STATUSES)[number];

export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type PriorityLevel = (typeof PRIORITIES)[number];

export const TASK_STATUSES = ["todo", "in_progress", "done", "cancelled"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const ACTIVITY_TYPES = [
  "note",
  "call",
  "meeting",
  "email",
  "file_upload",
  "ai_summary",
  "status_change",
  "task_created",
  "reminder_set",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const GENERATION_KINDS = [
  "summary",
  "actions",
  "follow_up",
  "risks",
  "transcription",
  "priority_score",
] as const;
export type GenerationKind = (typeof GENERATION_KINDS)[number];

export const REMINDER_STATUSES = ["pending", "sent", "dismissed"] as const;
export type ReminderStatus = (typeof REMINDER_STATUSES)[number];

export const WORKSPACE_ROLES = ["owner", "admin", "member"] as const;
export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export const NOTE_SOURCE_TYPES = ["typed", "voice", "import", "mobile_quick"] as const;
export type NoteSourceType = (typeof NOTE_SOURCE_TYPES)[number];
