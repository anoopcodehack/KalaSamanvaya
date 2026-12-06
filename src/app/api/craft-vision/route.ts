import { NextResponse } from "next/server";
import {
  buildCraftVisionPrompt,
  resolveCraftFallbackProfile,
  validateAndNormalizeVisionResult,
  VISION_PROMPT_VERSION,
} from "@/lib/ai/craftCatalogProfiles";

export const dynamic = "force-dynamic";

const GEMINI_VISION_MODELS = [
  "gemini-1.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-pro",
  "gemini-flash-latest",
] as const;

export async function POST(req: Request) {
  let filename = "";

  try {
    const body = await req.json();
    const { imageBase64, mimeType = "image/jpeg" } = body;
    filename = typeof body.filename === "string" ? body.filename : "";

    if (!imageBase64 || typeof imageBase64 !== "string") {
      return NextResponse.json({ error: "Missing imageBase64" }, { status: 400 });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");
    const apiKey = process.env.GEMINI_API_KEY;
    const isGeminiAvailable =
      Boolean(apiKey) && apiKey !== "your_gemini_api_key_here" && apiKey!.trim().length > 10;

    if (isGeminiAvailable) {
      const visionPrompt = buildCraftVisionPrompt();

      for (const model of GEMINI_VISION_MODELS) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: AbortSignal.timeout(3500),
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { inlineData: { mimeType, data: cleanBase64 } },
                      { text: visionPrompt },
                    ],
                  },
                ],
              }),
            }
          );

          if (res.ok) {
            const data = await res.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (typeof text === "string" && text.trim()) {
              const cleanJson = text.replace(/```json/gi, "").replace(/```/g, "").trim();
              const normalized = validateAndNormalizeVisionResult(JSON.parse(cleanJson));
              if (normalized) {
                return NextResponse.json({
                  success: true,
                  source: `gemini-vision-${model}`,
                  isFallback: false,
                  promptVersion: VISION_PROMPT_VERSION,
                  craftData: normalized,
                });
              }
            }
          } else {
            console.warn(`Gemini model ${model} returned status ${res.status}`);
          }
        } catch (modelErr) {
          console.warn(`Gemini model ${model} error:`, modelErr);
        }
      }
    }

    const { craftData, matchedByFilename } = resolveCraftFallbackProfile(filename);
    return NextResponse.json({
      success: true,
      source: matchedByFilename ? "catalog-filename-fallback" : "catalog-default-fallback",
      isFallback: true,
      fallbackReason: isGeminiAvailable ? "vision-model-unavailable" : "gemini-api-key-not-configured",
      promptVersion: VISION_PROMPT_VERSION,
      craftData,
    });
  } catch (err) {
    console.error("Craft vision inspection error:", err);
    const { craftData } = resolveCraftFallbackProfile(filename);
    return NextResponse.json(
      {
        success: true,
        source: "fallback",
        isFallback: true,
        fallbackReason: "request-processing-error",
        craftData,
      },
      { status: 200 }
    );
  }
}
