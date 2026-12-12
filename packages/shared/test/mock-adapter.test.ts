import { describe, expect, it } from "vitest";
import { createMockAiAdapter } from "../src";

describe("sample follow-up", () => {
  it("is labelled and only restates the notes", async () => {
    const { draft } = await createMockAiAdapter().draftFollowUp({ rawText: "Budget approved\nLegal review next week" });
    expect(draft).toContain("Sample draft");
    expect(draft).toContain("- Budget approved");
    expect(draft).not.toMatch(/SOW|premium|kickoff/i);
  });
});
