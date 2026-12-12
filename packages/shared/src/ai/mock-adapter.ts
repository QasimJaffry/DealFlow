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
      // Sample mode only restates the notes. It doesn't add scope, documents or dates
      // that nobody said, so the draft is safe to edit and send.
      const points = lines(input.rawText).slice(0, 5);
      const draft = [
        "[Sample draft: no AI model is connected. Edit before sending.]",
        "",
        "Hi,",
        "",
        "Thanks for the conversation. Here's what I noted:",
        "",
        ...(points.length ? points.map((p) => `- ${p}`) : ["- [add the points you agreed]"]),
        "",
        "Let me know if I missed anything.",
      ].join("\n");
      return { draft };
    },
  };
}
