import { NextResponse } from "next/server";
import path from "node:path";
import { readFile } from "node:fs/promises";

/**
 * Local on-disk copy of AngelOne's scrip master.
 *
 * Default location (relative to repo root):
 *   data/scrip-master/OpenAPIScripMaster.json
 *
 * Override via env:
 *   SCRIP_MASTER_LOCAL_PATH=/absolute/or/relative/path.json
 */
const DEFAULT_LOCAL_SCRIP_MASTER_PATH = path.join(
  process.cwd(),
  "data",
  "scrip-master",
  "OpenAPIScripMaster.json"
);

const LOCAL_SCRIP_MASTER_PATH = process.env.SCRIP_MASTER_LOCAL_PATH
  ? path.isAbsolute(process.env.SCRIP_MASTER_LOCAL_PATH)
    ? process.env.SCRIP_MASTER_LOCAL_PATH
    : path.join(process.cwd(), process.env.SCRIP_MASTER_LOCAL_PATH)
  : DEFAULT_LOCAL_SCRIP_MASTER_PATH;

// Cache the parsed array in memory for 24 hours
let cache: { data: unknown; timestamp: number } | null = null;
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

async function loadScripMasterFromDisk(): Promise<unknown[]> {
  const raw = await readFile(LOCAL_SCRIP_MASTER_PATH, "utf8");
  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error(
      `Invalid scrip master JSON at ${LOCAL_SCRIP_MASTER_PATH} (expected top-level array, got ${typeof parsed})`
    );
  }
  return parsed;
}

export async function GET() {
  try {
    const cacheControl = "public, max-age=86400"; // 24h browser cache

    // Check if we have valid cached data
    if (cache && Date.now() - cache.timestamp < CACHE_DURATION) {
      console.log("📦 Serving scrip master from server cache");
      return NextResponse.json({
        success: true,
        data: cache.data,
        cached: true,
        source: "local-file",
        filePath: LOCAL_SCRIP_MASTER_PATH,
        cacheAge: Math.floor((Date.now() - cache.timestamp) / 1000 / 60), // age in minutes
      }, { headers: { "Cache-Control": cacheControl } });
    }

    console.log("📄 Loading scrip master from local file...", {
      filePath: LOCAL_SCRIP_MASTER_PATH,
    });

    const data = await loadScripMasterFromDisk();

    if (data.length === 0) {
      console.warn("⚠️ Loaded empty scrip master data");
    }

    // Update cache
    cache = { data, timestamp: Date.now() };
    console.log(`✅ Loaded ${data.length.toLocaleString()} scrips from local file`);

    return NextResponse.json({
      success: true,
      data,
      cached: false,
      source: "local-file",
      filePath: LOCAL_SCRIP_MASTER_PATH,
      count: data.length,
    }, { headers: { "Cache-Control": cacheControl } });
  } catch (error) {
    console.error("❌ Error loading scrip master from local file:", error);

    // If we have stale cache, return it with a warning
    if (cache) {
      console.log("⚠️ Returning stale cache due to error");
      return NextResponse.json(
        {
          success: true,
          data: cache.data,
          cached: true,
          stale: true,
          source: "local-file",
          filePath: LOCAL_SCRIP_MASTER_PATH,
          cacheAge: Math.floor((Date.now() - cache.timestamp) / 1000 / 60),
          error: error instanceof Error ? error.message : "Unknown error",
        },
        { status: 200 }
      );
    }

    const help =
      `Missing local scrip master file.\n\n` +
      `Expected at:\n  ${LOCAL_SCRIP_MASTER_PATH}\n\n` +
      `Create it by downloading AngelOne's scrip master once, e.g.:\n` +
      `  mkdir -p data/scrip-master && ` +
      `curl -L "https://margincalculator.angelone.in/OpenAPI_File/files/OpenAPIScripMaster.json" ` +
      `-o data/scrip-master/OpenAPIScripMaster.json\n\n` +
      `Or set SCRIP_MASTER_LOCAL_PATH to point to your local JSON file.`;

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load scrip master",
        help,
        filePath: LOCAL_SCRIP_MASTER_PATH,
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

// Ensure Node runtime (fs access)
export const runtime = "nodejs";

// Optional: Add revalidation for static optimization
export const revalidate = 86400; // 24 hours

