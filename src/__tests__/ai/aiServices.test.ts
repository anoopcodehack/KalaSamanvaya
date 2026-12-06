import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  buildCraftConciergePrompt,
  CHAT_PROMPT_VERSION,
} from "@/lib/ai/prompts/craftConciergePrompt";
import {
  getFallbackChatResponse,
  resolveChatActionLink,
} from "@/lib/ai/chatFallback";
import {
  buildCraftVisionPrompt,
  inferCraftKeyFromFilename,
  resolveCraftFallbackProfile,
  validateAndNormalizeVisionResult,
  VISION_PROMPT_VERSION,
} from "@/lib/ai/craftCatalogProfiles";
import { chunkTtsText, clearTtsCache, synthesizeSpeech } from "@/lib/voice/ttsProvider";

describe("Chat Concierge Prompt & Fallback Engine", () => {
  it("builds versioned Kannada and English prompts", () => {
    const knPrompt = buildCraftConciergePrompt("ಕಸೂತಿ ಬೆಲೆ ಎಷ್ಟು?", true);
    const enPrompt = buildCraftConciergePrompt("What is MSI?", false);

    expect(knPrompt).toContain(CHAT_PROMPT_VERSION);
    expect(knPrompt).toContain("KANNADA");
    expect(enPrompt).toContain("What is MSI?");
    expect(enPrompt).toContain("MSI_i = 0.45 * A_i");
  });

  it("returns localized intent responses and action links", () => {
    const enResp = getFallbackChatResponse("Tell me about the 200 bulk allocation", false);
    expect(enResp).toContain("200");
    const link = resolveChatActionLink("bulk allocation", enResp, false);
    expect(link.href).toBe("/b2b");

    const knResp = getFallbackChatResponse("ಕುಶಲಕರ್ಮಿಗಳಿಗೆ 75% ಕೂಲಿ ಹೇಗೆ?", true);
    expect(knResp).toContain("75%");
    const knLink = resolveChatActionLink("ಕೂಲಿ", knResp, true);
    expect(knLink.href).toBe("/impact");
  });
});

describe("Craft Vision Taxonomy & Schema Validator", () => {
  it("builds a versioned vision prompt", () => {
    const prompt = buildCraftVisionPrompt();
    expect(prompt).toContain(VISION_PROMPT_VERSION);
    expect(prompt).toContain("Yakshagana");
  });

  it("validates and clamps model JSON output safely", () => {
    const normalized = validateAndNormalizeVisionResult({
      craft: "Kasuti",
      name: "Dharwad Shawl",
      handcraftHours: "38",
      pricePerUnitINR: 1850,
      units: 12,
      confidence: 1.4,
    });

    expect(normalized).not.toBeNull();
    expect(normalized?.confidence).toBe(0.99);
    expect(normalized?.handcraftHours).toBe(38);
    expect(validateAndNormalizeVisionResult({ foo: "bar" })).toBeNull();
  });

  it("calibrates fallback confidence lower than live AI predictions", () => {
    expect(inferCraftKeyFromFilename("kasuti_shawl.jpg")).toEqual({
      key: "kasuti",
      matchedByFilename: true,
    });
    const matched = resolveCraftFallbackProfile("bidri_plate.png");
    const unmatched = resolveCraftFallbackProfile("IMG_001.jpg");

    expect(matched.matchedByFilename).toBe(true);
    expect(matched.craftData.confidence).toBeLessThan(0.8);
    expect(unmatched.matchedByFilename).toBe(false);
    expect(unmatched.craftData.confidence).toBeLessThan(matched.craftData.confidence);
  });
});

describe("Multi-Provider TTS Service", () => {
  beforeEach(() => {
    clearTtsCache();
    delete process.env.GOOGLE_CLOUD_TTS_API_KEY;
    delete process.env.CUSTOM_TTS_ENDPOINT;
    delete process.env.ENABLE_LEGACY_TRANSLATE_TTS;
    vi.restoreAllMocks();
  });

  it("chunks long text cleanly within max character bounds", () => {
    const longText = Array(15).fill("ಕಲಾ ಸಮನ್ವಯ ಕುಶಲಕರ್ಮಿ ವೇದಿಕೆ.").join(" ");
    const chunks = chunkTtsText(longText, 120, 5);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.length).toBeLessThanOrEqual(5);
    expect(chunks.every((c) => c.length <= 120)).toBe(true);
  });

  it("prioritizes official Google Cloud TTS when configured and caches responses", async () => {
    process.env.GOOGLE_CLOUD_TTS_API_KEY = "test-cloud-tts-key";
    const fakeAudio = Buffer.from("ID3-mock-mp3-payload");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ audioContent: fakeAudio.toString("base64") }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const first = await synthesizeSpeech("ನಮಸ್ಕಾರ", "kn");
    expect(first?.provider).toBe("google-cloud-tts");
    expect(first?.cacheHit).toBe(false);
    expect(first?.audio.toString()).toBe("ID3-mock-mp3-payload");

    const second = await synthesizeSpeech("ನಮಸ್ಕಾರ", "kn");
    expect(second?.cacheHit).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns null when all providers are disabled or unavailable", async () => {
    process.env.ENABLE_LEGACY_TRANSLATE_TTS = "false";
    const res = await synthesizeSpeech("Hello", "en");
    expect(res).toBeNull();
  });
});
