import { describe, expect, it } from "vitest";
import { actionsReply, createMockAiAdapter, followUpReply, readModelReply, summaryReply } from "../src";

describe("readModelReply", () => {
  it("reads a fenced reply", () => {
    const out = readModelReply(summaryReply, '```json\n{"concise":"- Budget approved","detailed":"Budget approved for Q3."}\n```');
    expect(out.concise).toBe("- Budget approved");
    expect(out.confidenceNote).toBeUndefined();
  });

  it("keeps an empty actions list instead of treating it as a failure", () => {
    expect(readModelReply(actionsReply, '{"actions":[],"risks":[],"blockers":[]}').actions).toEqual([]);
  });

  it("fills missing risk and blocker lists", () => {
    const out = readModelReply(actionsReply, '{"actions":[{"title":"Send SOW","dueHint":null}]}');
    expect(out).toEqual({ actions: [{ title: "Send SOW", dueHint: undefined }], risks: [], blockers: [] });
  });

  it("names the missing field when a summary has no detail", () => {
    expect(() => readModelReply(summaryReply, '{"concise":"x"}')).toThrow("missing detailed");
  });

  it("rejects an empty draft", () => {
    expect(() => readModelReply(followUpReply, '{"draft":"   "}')).toThrow("missing draft");
  });

  it("throws on a reply with no JSON", () => {
    expect(() => readModelReply(summaryReply, "Sorry, I can't do that.")).toThrow("no JSON object");
  });
});

describe("sample follow-up", () => {
  it("is labelled and only restates the notes", async () => {
    const { draft } = await createMockAiAdapter().draftFollowUp({ rawText: "Budget approved\nLegal review next week" });
    expect(draft).toContain("Sample draft");
    expect(draft).toContain("- Budget approved");
    expect(draft).not.toMatch(/SOW|premium|kickoff/i);
  });
});
