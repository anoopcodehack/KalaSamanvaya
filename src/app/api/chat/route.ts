import { NextResponse } from "next/server";
import { buildCraftConciergePrompt, CHAT_PROMPT_VERSION } from "@/lib/ai/prompts/craftConciergePrompt";
import { getFallbackChatResponse, resolveChatActionLink } from "@/lib/ai/chatFallback";

export const dynamic = "force-dynamic";

const GEMINI_CHAT_MODELS = ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-pro"] as const;

export async function GET() {
  return NextResponse.json({
    status: "online",
    service: "KalaSamanvaya Craft Concierge AI",
    promptVersion: CHAT_PROMPT_VERSION,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const userMessage = typeof body.message === "string" ? body.message.trim() : "";
    const clientLanguage = body.language as string | undefined;

    if (!userMessage) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const hasKannadaUnicode = /[\u0C80-\u0CFF]/.test(userMessage);
    const isKannada = hasKannadaUnicode || clientLanguage === "kn";

    const apiKey = process.env.GEMINI_API_KEY;
    const isGeminiAvailable =
      Boolean(apiKey) && apiKey !== "your_gemini_api_key_here" && apiKey!.trim().length > 10;

    let botResponse = "";
    let provider: string = "heuristic-fallback";

    if (isGeminiAvailable) {
      const prompt = buildCraftConciergePrompt(userMessage, isKannada);

      for (const model of GEMINI_CHAT_MODELS) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: AbortSignal.timeout(2500),
              body: JSON.stringify({
                contents: [{ role: "user", parts: [{ text: prompt }] }],
                generationConfig: { maxOutputTokens: 2048, temperature: 0.7 },
              }),
            }
          );

          if (response.ok) {
            const data = await response.json();
            const textPart = data.candidates?.[0]?.content?.parts?.find(
              (p: { text?: string }) => typeof p.text === "string"
            );
            const candidateText = textPart?.text?.trim();
            if (candidateText) {
              if (isKannada && !/[\u0C80-\u0CFF]/.test(candidateText)) {
                console.warn("Gemini replied in English for a Kannada query, using Kannada fallback");
              } else {
                botResponse = candidateText;
                provider = model;
                break;
              }
            }
          }
        } catch (geminiErr) {
          console.warn(`Gemini chat model ${model} notice:`, geminiErr);
        }
      }
    }

    if (!botResponse) {
      botResponse = getFallbackChatResponse(userMessage, isKannada);
    }

    const actionLink = resolveChatActionLink(userMessage, botResponse, isKannada);

    return NextResponse.json({
      success: true,
      response: botResponse,
      actionLink,
      meta: {
        promptVersion: CHAT_PROMPT_VERSION,
        provider,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to generate chat response", details: String(error) },
      { status: 500 }
    );
  }
}
