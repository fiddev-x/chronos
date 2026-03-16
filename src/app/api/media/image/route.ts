/**
 * Image generation API route for CHRONOS.
 *
 * Generates scene images using explicitly configured providers:
 *   1. Gemini native image generation, if GOOGLE_IMAGE_GEMINI_MODEL is configured
 *   2. Imagen on Vertex AI, if GOOGLE_IMAGE_IMAGEN_MODEL + Vertex config is configured
 *   3. Returns structured failure info so the client can show polished placeholders
 *
 * Includes server-side in-memory cache for demo performance.
 */

import { NextRequest, NextResponse } from "next/server";
import { IMAGE_CONFIG, hashText } from "@/lib/mediaConfig";
import {
  createMediaFailureBody,
  createMediaIssue,
  getMediaDiagnosticsSummary,
  logMediaDiagnosticsOnce,
} from "@/lib/mediaDiagnostics";
import {
  generateWithGeminiNativeImage,
  generateWithImagen,
} from "@/lib/mediaProviders";
import type { MediaIssue } from "@/types/media";

// ── Server-side image cache ──

interface CachedImage {
  imageBase64: string;
  mimeType: string;
  timestamp: number;
}

const imageCache = new Map<string, CachedImage>();

// ── Circuit breakers: skip API calls after persistent failures ──
const CIRCUIT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

interface CircuitState {
  open: boolean;
  openUntil: number;
  lastIssue: MediaIssue | null;
}

const imagenCircuit: CircuitState = { open: false, openUntil: 0, lastIssue: null };
const geminiImageCircuit: CircuitState = { open: false, openUntil: 0, lastIssue: null };

function isCircuitOpen(circuit: CircuitState): boolean {
  if (!circuit.open) return false;
  if (Date.now() > circuit.openUntil) {
    circuit.open = false;
    circuit.lastIssue = null;
    return false;
  }
  return true;
}

function tripCircuit(circuit: CircuitState, issue: MediaIssue): void {
  circuit.open = true;
  circuit.openUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
  circuit.lastIssue = issue;
  console.warn(
    `[media/image] Circuit breaker tripped for ${issue.provider} due to ${issue.code}: ${issue.message}`
  );
}

function getCircuitFailure(circuit: CircuitState, provider: string) {
  const rootIssue = circuit.lastIssue;
  return createMediaFailureBody(
    createMediaIssue({
      code: `${provider}_temporarily_disabled`,
      kind: "temporary",
      provider,
      title: `${provider} temporarily disabled`,
      message: rootIssue
        ? `${provider} was temporarily disabled after repeated failures: ${rootIssue.message}`
        : `${provider} was temporarily disabled after repeated failures.`,
      actions: rootIssue?.actions || [
        "Wait for the cooldown to expire, or fix the provider configuration and retry.",
      ],
      retryAfterMs: Math.max(0, circuit.openUntil - Date.now()),
      detail: rootIssue?.detail,
    }),
    "scene-placeholder"
  );
}

function getCached(key: string): CachedImage | null {
  const entry = imageCache.get(key);
  if (!entry) return null;
  // Expire after 30 minutes
  if (Date.now() - entry.timestamp > 30 * 60 * 1000) {
    imageCache.delete(key);
    return null;
  }
  return entry;
}

function setCached(key: string, image: CachedImage): void {
  // Evict oldest if at capacity
  if (imageCache.size >= IMAGE_CONFIG.maxCacheEntries) {
    const firstKey = imageCache.keys().next().value;
    if (firstKey) imageCache.delete(firstKey);
  }
  imageCache.set(key, image);
}

// ── API Route ──

export async function POST(request: NextRequest) {
  try {
    logMediaDiagnosticsOnce();

    const body = await request.json();
    const { prompt } = body;

    if (process.env.NODE_ENV === "development") {
      console.info(`[media/image] Request received (prompt length: ${typeof prompt === "string" ? prompt.length : "invalid"})`);
    }

    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "Missing image prompt" },
        { status: 400 }
      );
    }

    const diagnostics = getMediaDiagnosticsSummary();
    const configuredProviders = diagnostics.image.providers.filter(
      (provider) => provider.configured
    );

    if (configuredProviders.length === 0) {
      return NextResponse.json(
        createMediaFailureBody(
          createMediaIssue({
            code: "image_not_configured",
            kind: "configuration",
            provider: "image-generation",
            title: "Image generation is not configured",
            message:
              "No supported image provider is configured. CHRONOS will render premium placeholder scene cards instead.",
            actions: diagnostics.image.providers.map((provider) => provider.message),
          }),
          "scene-placeholder"
        ),
        { status: 500 }
      );
    }

    // Check cache
    const cacheKey = hashText(prompt.trim());
    const cached = getCached(cacheKey);
    if (cached) {
      return NextResponse.json({
        success: true,
        imageBase64: cached.imageBase64,
        mimeType: cached.mimeType,
        cached: true,
      });
    }

    // Fast-fail if both circuits are open
    if (isCircuitOpen(imagenCircuit) && isCircuitOpen(geminiImageCircuit)) {
      return NextResponse.json(getCircuitFailure(geminiImageCircuit, "image-generation"), {
        status: 503,
      });
    }

    const providerOrder = IMAGE_CONFIG.providerOrder;
    const attempts = [] as MediaIssue[];

    for (const provider of providerOrder) {
      if (provider === "gemini") {
        if (isCircuitOpen(geminiImageCircuit)) {
          attempts.push(getCircuitFailure(geminiImageCircuit, "gemini-native-image").issue!);
          continue;
        }

        const result = await generateWithGeminiNativeImage(prompt.trim());
        if (result.ok) {
          setCached(cacheKey, {
            imageBase64: result.imageBase64,
            mimeType: result.mimeType,
            timestamp: Date.now(),
          });
          return NextResponse.json({
            success: true,
            imageBase64: result.imageBase64,
            mimeType: result.mimeType,
            cached: false,
            provider: result.provider,
          });
        }

        attempts.push(result.issue);
        if (result.tripCircuit) {
          tripCircuit(geminiImageCircuit, result.issue);
        }
        continue;
      }

      if (provider === "imagen") {
        if (isCircuitOpen(imagenCircuit)) {
          attempts.push(getCircuitFailure(imagenCircuit, "vertex-imagen").issue!);
          continue;
        }

        const result = await generateWithImagen(prompt.trim());
        if (result.ok) {
          setCached(cacheKey, {
            imageBase64: result.imageBase64,
            mimeType: result.mimeType,
            timestamp: Date.now(),
          });
          return NextResponse.json({
            success: true,
            imageBase64: result.imageBase64,
            mimeType: result.mimeType,
            cached: false,
            provider: result.provider,
          });
        }

        attempts.push(result.issue);
        if (result.tripCircuit) {
          tripCircuit(imagenCircuit, result.issue);
        }
      }
    }

    const primaryIssue = attempts[0];
    if (primaryIssue) {
      console.warn(
        `[media/image] ${primaryIssue.code}: ${primaryIssue.message}`,
        primaryIssue.detail || ""
      );
    }

    return NextResponse.json(
      createMediaFailureBody(
        primaryIssue ||
          createMediaIssue({
            code: "image_generation_unavailable",
            kind: "temporary",
            provider: "image-generation",
            title: "Image generation unavailable",
            message:
              "All configured image providers failed, so CHRONOS is using polished placeholders for scene cards.",
            actions: [
              "Review the image-provider diagnostics in the server logs.",
              "Update provider model environment variables to documented, currently supported models.",
            ],
          }),
        "scene-placeholder"
      ),
      { status: primaryIssue?.kind === "configuration" ? 500 : 503 }
    );
  } catch (error) {
    console.error("[media/image] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Image generation failed",
      },
      { status: 500 }
    );
  }
}

