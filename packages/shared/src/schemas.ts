import { z } from "zod";
import {
  ACTIVITY_TYPES,
  DEAL_STATUSES,
  DEAL_STAGES,
  GENERATION_KINDS,
  PRIORITIES,
  REMINDER_STATUSES,
  TASK_STATUSES,
  WORKSPACE_ROLES,
  NOTE_SOURCE_TYPES,
} from "./enums";

export const uuid = z.string().uuid();

export const clientSchema = z.object({
  id: uuid,
  workspace_id: uuid,
  name: z.string().min(1),
  company: z.string().nullable().optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  tags: z.array(z.string()).default([]),
  created_by: uuid.nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

const dealStage = z.enum(DEAL_STAGES);
const dealStatus = z.enum(DEAL_STATUSES);
const priority = z.enum(PRIORITIES);

export const dealSchema = z.object({
  id: uuid,
  workspace_id: uuid,
  client_id: uuid.nullable(),
  owner_id: uuid,
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  stage: dealStage,
  status: dealStatus,
  priority: priority,
  value: z.number().nullable().optional(),
  currency: z.string().nullable().optional(),
  source: z.string().nullable().optional(),
  last_activity_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

const activityType = z.enum(ACTIVITY_TYPES);

export const activitySchema = z.object({
  id: uuid,
  workspace_id: uuid,
  deal_id: uuid,
  actor_id: uuid,
  type: activityType,
  title: z.string(),
  body: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
  created_at: z.string(),
});

const taskStatus = z.enum(TASK_STATUSES);

export const taskSchema = z.object({
  id: uuid,
  workspace_id: uuid,
  deal_id: uuid.nullable(),
  activity_id: uuid.nullable(),
  assignee_id: uuid.nullable(),
  created_by: uuid,
  title: z.string(),
  description: z.string().nullable().optional(),
  status: taskStatus,
  priority: priority,
  due_at: z.string().nullable().optional(),
  completed_at: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string(),
});

const reminderStatus = z.enum(REMINDER_STATUSES);

export const reminderSchema = z.object({
  id: uuid,
  workspace_id: uuid,
  deal_id: uuid.nullable(),
  task_id: uuid.nullable(),
  user_id: uuid,
  title: z.string(),
  due_at: z.string(),
  status: reminderStatus,
  channel: z.string().nullable().optional(),
  created_at: z.string(),
});

const workspaceRole = z.enum(WORKSPACE_ROLES);

export const workspaceMemberSchema = z.object({
  id: uuid,
  workspace_id: uuid,
  user_id: uuid,
  role: workspaceRole,
  created_at: z.string(),
});

const noteSource = z.enum(NOTE_SOURCE_TYPES);

export const noteSchema = z.object({
  id: uuid,
  workspace_id: uuid,
  deal_id: uuid,
  activity_id: uuid.nullable(),
  author_id: uuid,
  source_type: noteSource,
  raw_text: z.string(),
  transcript_text: z.string().nullable().optional(),
  created_at: z.string(),
});

const generationKind = z.enum(GENERATION_KINDS);
const generationRowStatus = z.enum(["pending", "completed", "failed"]);

export const aiGenerationSchema = z.object({
  id: uuid,
  workspace_id: uuid,
  deal_id: uuid.nullable(),
  activity_id: uuid.nullable(),
  note_id: uuid.nullable(),
  kind: generationKind,
  provider: z.string(),
  model: z.string().nullable().optional(),
  input_snapshot: z.record(z.string(), z.unknown()).default({}),
  output_text: z.string().nullable().optional(),
  output_json: z.record(z.string(), z.unknown()).nullable().optional(),
  status: generationRowStatus,
  created_at: z.string(),
});

export type Client = z.infer<typeof clientSchema>;
export type Deal = z.infer<typeof dealSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type Task = z.infer<typeof taskSchema>;
export type Reminder = z.infer<typeof reminderSchema>;
export type Note = z.infer<typeof noteSchema>;
export type AiGeneration = z.infer<typeof aiGenerationSchema>;
