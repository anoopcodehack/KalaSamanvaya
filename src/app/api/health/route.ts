import { NextResponse } from "next/server";
import { getMongoDb } from "@/lib/db/mongodb";

export const dynamic = "force-dynamic";

export async function GET() {
  const mongoConfigured = Boolean(process.env.MONGODB_URI?.trim());
  let dbStatus: "connected" | "in-memory-fallback" = "in-memory-fallback";

  if (mongoConfigured) {
    const mongo = await getMongoDb();
    if (mongo) {
      dbStatus = "connected";
    }
  }

  return NextResponse.json({
    status: "healthy",
    service: "kalasamanvaya",
    timestamp: new Date().toISOString(),
    database: {
      mode: dbStatus,
      mongoConfigured,
    },
    integrations: {
      geminiConfigured: Boolean(
        process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"
      ),
      googleCloudTtsConfigured: Boolean(process.env.GOOGLE_CLOUD_TTS_API_KEY?.trim()),
      customTtsConfigured: Boolean(process.env.CUSTOM_TTS_ENDPOINT?.trim()),
    },
  });
}
