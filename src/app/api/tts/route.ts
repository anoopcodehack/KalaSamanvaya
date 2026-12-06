import { NextResponse } from "next/server";
import { synthesizeSpeech } from "@/lib/voice/ttsProvider";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const text = searchParams.get("text") || "";
    const lang = searchParams.get("lang") || "kn";

    if (!text.trim()) {
      return NextResponse.json({ error: "Text parameter is required" }, { status: 400 });
    }

    const result = await synthesizeSpeech(text, lang);
    if (!result) {
      return NextResponse.json(
        {
          error: "No TTS provider succeeded; use client browser speechSynthesis fallback",
          fallbackMode: "browser-speech-synthesis",
        },
        { status: 503 }
      );
    }

    return new NextResponse(new Uint8Array(result.audio), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400, immutable",
        "X-TTS-Provider": result.provider,
        "X-Cache": result.cacheHit ? "HIT" : "MISS",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "TTS generation failed", details: String(error) },
      { status: 500 }
    );
  }
}
