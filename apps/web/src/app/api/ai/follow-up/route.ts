import { NextResponse } from "next/server";
import { draftFollowUpAi } from "@/lib/ai/openrouter";
import { getUserForApiRoute } from "@/lib/supabase/api-route-auth";

export async function POST(req: Request) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return NextResponse.json({ error: "Service unavailable" }, { status: 503 });
  }
  const { user } = await getUserForApiRoute(req);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    rawText?: string;
    tone?: "professional" | "warm" | "direct";
    lastSummary?: string;
  };

  if (!body.rawText?.trim()) {
    return NextResponse.json({ error: "rawText required" }, { status: 400 });
  }

  const out = await draftFollowUpAi({
    rawText: body.rawText,
    tone: body.tone,
    lastSummary: body.lastSummary,
  });

  return NextResponse.json(out);
}
