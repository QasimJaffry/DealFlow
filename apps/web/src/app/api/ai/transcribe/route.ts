import { NextResponse } from "next/server";
import { transcribeAudioAi } from "@/lib/ai/openrouter";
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
    audioBase64?: string;
    mimeType?: string;
  };

  if (!body.audioBase64?.trim()) {
    return NextResponse.json({ error: "audioBase64 required" }, { status: 400 });
  }

  const out = await transcribeAudioAi({
    audioBase64: body.audioBase64,
    mimeType: body.mimeType ?? "audio/webm",
  });
  if (!out.text) {
    return NextResponse.json(
      { error: "Transcription unavailable for this audio." },
      { status: 502 },
    );
  }
  return NextResponse.json(out);
}
