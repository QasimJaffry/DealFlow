import { NextResponse } from "next/server";
import { generateSummaryAi } from "@/lib/ai/openrouter";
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
    dealTitle?: string;
    clientName?: string;
    stage?: string;
  };

  if (!body.rawText?.trim()) {
    return NextResponse.json({ error: "rawText required" }, { status: 400 });
  }

  const out = await generateSummaryAi({
    rawText: body.rawText,
    dealTitle: body.dealTitle,
    clientName: body.clientName,
    stage: body.stage,
  });

  return NextResponse.json(out);
}
