/**
 * Multi-provider Text-to-Speech synthesis service for KalaSamanvaya.
 *
 * Provider priority:
 * 1. Official Google Cloud Text-to-Speech API (when GOOGLE_CLOUD_TTS_API_KEY is set)
 * 2. Optional self-hosted/custom TTS microservice (when CUSTOM_TTS_ENDPOINT is set)
 * 3. Legacy translate_tts compatibility fallback (only when ENABLE_LEGACY_TRANSLATE_TTS !== "false")
 *
 * Includes bounded chunking, strict fetch timeouts, and an in-memory LRU cache
 * to reduce external API traffic and latency under repeated playback.
 */

export interface TtsSynthesisResult {
  audio: Buffer;
  provider: "google-cloud-tts" | "custom-tts" | "legacy-translate-fallback";
  cacheHit: boolean;
}

interface CacheEntry {
  audio: Buffer;
  provider: TtsSynthesisResult["provider"];
  expiresAt: number;
}

const MAX_CACHE_SIZE = 100;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const audioCache = new Map<string, CacheEntry>();

export function chunkTtsText(text: string, maxLen = 160, maxChunks = 5): string[] {
  const clean = text.trim().replace(/\s+/g, " ");
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks: string[] = [];
  const sentences = clean.split(/(?<=[.!?।॥\n])\s+/);
  let current = "";

  for (const sentence of sentences) {
    if ((current + " " + sentence).trim().length <= maxLen) {
      current = (current + " " + sentence).trim();
    } else {
      if (current) chunks.push(current);
      if (sentence.length <= maxLen) {
        current = sentence;
      } else {
        const words = sentence.split(" ");
        let subChunk = "";
        for (const word of words) {
          if ((subChunk + " " + word).trim().length <= maxLen) {
            subChunk = (subChunk + " " + word).trim();
          } else {
            if (subChunk) chunks.push(subChunk);
            subChunk = word;
          }
        }
        current = subChunk;
      }
    }
  }

  if (current) chunks.push(current);
  return chunks.slice(0, maxChunks);
}

function getCachedAudio(key: string): CacheEntry | null {
  const hit = audioCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    audioCache.delete(key);
    return null;
  }
  // Refresh LRU recency
  audioCache.delete(key);
  audioCache.set(key, hit);
  return hit;
}

function setCachedAudio(key: string, entry: Omit<CacheEntry, "expiresAt">): void {
  if (audioCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, {
    ...entry,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

async function synthesizeViaGoogleCloudTts(
  text: string,
  lang: "kn" | "en"
): Promise<Buffer | null> {
  const apiKey = process.env.GOOGLE_CLOUD_TTS_API_KEY?.trim();
  if (!apiKey) return null;

  const languageCode = lang === "kn" ? "kn-IN" : "en-IN";
  const voiceName = lang === "kn" ? "kn-IN-Standard-A" : "en-IN-Standard-A";

  const res = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(5000),
      body: JSON.stringify({
        input: { text: text.slice(0, 800) },
        voice: { languageCode, name: voiceName },
        audioConfig: { audioEncoding: "MP3", speakingRate: 0.96 },
      }),
    }
  );

  if (!res.ok) {
    console.warn(`Google Cloud TTS returned status ${res.status}`);
    return null;
  }

  const data = (await res.json()) as { audioContent?: string };
  if (!data.audioContent) return null;
  return Buffer.from(data.audioContent, "base64");
}

async function synthesizeViaCustomEndpoint(
  text: string,
  lang: "kn" | "en"
): Promise<Buffer | null> {
  const endpoint = process.env.CUSTOM_TTS_ENDPOINT?.trim();
  if (!endpoint) return null;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(process.env.CUSTOM_TTS_API_KEY
        ? { Authorization: `Bearer ${process.env.CUSTOM_TTS_API_KEY}` }
        : {}),
    },
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify({ text: text.slice(0, 800), lang }),
  });

  if (!res.ok) {
    console.warn(`Custom TTS endpoint returned status ${res.status}`);
    return null;
  }

  return Buffer.from(await res.arrayBuffer());
}

async function synthesizeViaLegacyFallback(
  text: string,
  lang: "kn" | "en"
): Promise<Buffer | null> {
  if (process.env.ENABLE_LEGACY_TRANSLATE_TTS === "false") {
    return null;
  }

  const targetLang = lang === "kn" ? "kn" : "en-IN";
  const chunks = chunkTtsText(text);
  const buffers: Buffer[] = [];

  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${targetLang}&q=${encodeURIComponent(chunk)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      },
    });

    if (!res.ok) {
      return null;
    }

    buffers.push(Buffer.from(await res.arrayBuffer()));
  }

  return buffers.length > 0 ? Buffer.concat(buffers) : null;
}

export async function synthesizeSpeech(
  rawText: string,
  rawLang: string
): Promise<TtsSynthesisResult | null> {
  const text = rawText.trim();
  if (!text) return null;

  const lang: "kn" | "en" = rawLang === "kn" ? "kn" : "en";
  const cacheKey = `${lang}:${text.slice(0, 800)}`;

  const cached = getCachedAudio(cacheKey);
  if (cached) {
    return {
      audio: cached.audio,
      provider: cached.provider,
      cacheHit: true,
    };
  }

  // 1. Official Google Cloud TTS
  try {
    const cloudAudio = await synthesizeViaGoogleCloudTts(text, lang);
    if (cloudAudio && cloudAudio.byteLength > 0) {
      setCachedAudio(cacheKey, { audio: cloudAudio, provider: "google-cloud-tts" });
      return { audio: cloudAudio, provider: "google-cloud-tts", cacheHit: false };
    }
  } catch (err) {
    console.warn("Google Cloud TTS error:", err);
  }

  // 2. Custom self-hosted / IndicTTS endpoint
  try {
    const customAudio = await synthesizeViaCustomEndpoint(text, lang);
    if (customAudio && customAudio.byteLength > 0) {
      setCachedAudio(cacheKey, { audio: customAudio, provider: "custom-tts" });
      return { audio: customAudio, provider: "custom-tts", cacheHit: false };
    }
  } catch (err) {
    console.warn("Custom TTS error:", err);
  }

  // 3. Legacy compatibility fallback
  try {
    const legacyAudio = await synthesizeViaLegacyFallback(text, lang);
    if (legacyAudio && legacyAudio.byteLength > 0) {
      setCachedAudio(cacheKey, { audio: legacyAudio, provider: "legacy-translate-fallback" });
      return { audio: legacyAudio, provider: "legacy-translate-fallback", cacheHit: false };
    }
  } catch (err) {
    console.warn("Legacy TTS fallback error:", err);
  }

  return null;
}

export function clearTtsCache(): void {
  audioCache.clear();
}
