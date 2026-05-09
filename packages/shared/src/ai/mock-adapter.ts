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
          : "• No clear points extracted from the sample note yet.\n• Add more transcript detail to improve the generated summary.";
      const detailed = [
        input.dealTitle ? `Deal: ${input.dealTitle}` : null,
        input.clientName ? `Client: ${input.clientName}` : null,
        input.stage ? `Stage: ${input.stage}` : null,
        "",
        "Detailed summary (sample AI):",
        concise,
        "",
        "What this demonstrates:",
        "- The AI summarizes long notes or call transcripts into key points.",
        "- It highlights risks and next steps for faster follow-ups.",
      ]
        .filter((x) => x !== null)
        .join("\n");
      return {
        concise,
        detailed,
        confidenceNote:
          "Sample AI output (demo mode). Connect OpenRouter to generate live responses from your real notes.",
      };
    },

    async extractActions(input: ExtractActionsInput): Promise<ExtractActionsOutput> {
      const sentences = input.rawText
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 12);
      const actions = sentences.slice(0, 3).map((s, i) => ({
        title: s.length > 120 ? `${s.slice(0, 117)}…` : s,
        dueHint: i === 0 ? "within 1 business day" : undefined,
      }));
      return {
        actions: actions.length
          ? actions
          : [{ title: "Follow up on open items captured in this transcript" }],
        risks: [
          "This is sample extraction output - verify decisions and dates before sending externally.",
        ],
        blockers: [],
      };
    },

    async draftFollowUp(input: FollowUpInput): Promise<FollowUpOutput> {
      const draft = [
        "Hi team,",
        "",
        "Thanks again for today's conversation. Here is a quick recap and next steps from our discussion:",
        "",
        "- We aligned on scope for the premium service package.",
        "- We will share an updated SOW and implementation timeline.",
        "- We flagged legal/security questions for follow-up this week.",
        "",
        "Please reply with any edits, and we will finalize the plan before kickoff.",
        "",
        "---",
        "Generated from sample AI + Whisper transcript notes:",
        input.rawText.slice(0, 400) + (input.rawText.length > 400 ? "…" : ""),
      ].join("\n");
      return {
        draft,
        suggestedReminder: "Follow up in 2 days if no reply",
      };
    },
  };
}
