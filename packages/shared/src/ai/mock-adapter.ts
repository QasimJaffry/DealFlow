import type {
  AiAdapter,
  ExtractActionsInput,
  ExtractActionsOutput,
  FollowUpInput,
  FollowUpOutput,
  SummaryInput,
  SummaryOutput,
} from "./types";

function lines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
}

export function createMockAiAdapter(): AiAdapter {
  return {
    async generateSummary(input: SummaryInput): Promise<SummaryOutput> {
      const bullets = lines(input.rawText).slice(0, 5);
      const concise =
        bullets.length > 0
          ? bullets.map((b) => `• ${b}`).join("\n")
          : "No clear points extracted — add more detail to the note.";
      const detailed = [
        input.dealTitle ? `Deal: ${input.dealTitle}` : null,
        input.clientName ? `Client: ${input.clientName}` : null,
        input.stage ? `Stage: ${input.stage}` : null,
        "",
        "Detailed summary:",
        concise,
      ]
        .filter((x) => x !== null)
        .join("\n");
      return {
        concise,
        detailed,
        confidenceNote: "Mock provider — connect OpenRouter for live AI.",
      };
    },

    async extractActions(input: ExtractActionsInput): Promise<ExtractActionsOutput> {
      const sentences = input.rawText
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 12);
      const actions = sentences.slice(0, 3).map((s, i) => ({
        title: s.length > 120 ? `${s.slice(0, 117)}…` : s,
        dueHint: i === 0 ? "next business day" : undefined,
      }));
      return {
        actions: actions.length
          ? actions
          : [{ title: "Follow up on open items from this note" }],
        risks: ["Information may be incomplete — confirm with the client."],
        blockers: [],
      };
    },

    async draftFollowUp(input: FollowUpInput): Promise<FollowUpOutput> {
      const draft = [
        "Hi — thanks for the conversation today.",
        "",
        "Quick recap: I'll align on next steps and share a short proposal outline by the date we discussed.",
        "",
        "Let me know if anything should be adjusted.",
        "",
        "---",
        "Drafted from your notes (mock AI):",
        input.rawText.slice(0, 400) + (input.rawText.length > 400 ? "…" : ""),
      ].join("\n");
      return {
        draft,
        suggestedReminder: "Follow up in 3 days if no reply",
      };
    },
  };
}
