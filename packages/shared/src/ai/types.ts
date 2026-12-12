import type { GenerationKind } from "../enums";

export type AiProviderName = "openrouter" | "mock";

export interface SummaryInput {
  rawText: string;
  dealTitle?: string;
  clientName?: string;
  stage?: string;
}

export interface SummaryOutput {
  concise: string;
  detailed: string;
  confidenceNote?: string;
}

export interface ExtractActionsInput {
  rawText: string;
  context?: string;
}

export interface ExtractedAction {
  title: string;
  dueHint?: string;
}

export interface ExtractActionsOutput {
  actions: ExtractedAction[];
  risks: string[];
  blockers: string[];
}

export interface FollowUpInput {
  rawText: string;
  tone?: "professional" | "warm" | "direct";
  lastSummary?: string;
}

export interface FollowUpOutput {
  draft: string;
  suggestedReminder?: string;
}

export interface TranscribeInput {
  audioBase64: string;
  mimeType: string;
}

export interface TranscribeOutput {
  text: string;
}

export interface AiGenerationRecord {
  kind: GenerationKind;
  provider: AiProviderName;
  model?: string;
  inputSnapshot: Record<string, unknown>;
  outputText?: string;
  outputJson?: Record<string, unknown>;
  status: "completed" | "failed";
}

export interface AiAdapter {
  generateSummary(input: SummaryInput): Promise<SummaryOutput>;
  extractActions(input: ExtractActionsInput): Promise<ExtractActionsOutput>;
  draftFollowUp(input: FollowUpInput): Promise<FollowUpOutput>;
  transcribeAudio?(input: TranscribeInput): Promise<TranscribeOutput>;
}

/** Which engine produced a result, so sample output is never saved or shown as a model's. */
export interface AiSource {
  provider: AiProviderName;
  model?: string;
}
