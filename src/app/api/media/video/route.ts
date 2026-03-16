/**
 * Video generation API route for CHRONOS.
 *
 * Supports two actions:
 *   POST { action: "generate", prompt, imageBase64? }  → starts async generation, returns operationName
 *   POST { action: "poll", operationName }              → checks status, returns video when ready
 *
 * Uses the Veo model via Google's Generative Language API.
 * Falls back gracefully — the client shows Ken Burns storyboard when video is unavailable.
 */

import { NextRequest, NextResponse } from "next/server";
import { VIDEO_CONFIG } from "@/lib/mediaConfig";
import {
  createMediaFailureBody,
  createMediaIssue,
  logMediaDiagnosticsOnce,
} from "@/lib/mediaDiagnostics";

// ── Server-side video cache (operation → result) ──

interface CachedVideo {
  videoBase64: string;
  mimeType: string;
  timestamp: number;
}

const videoCache = new Map<string, CachedVideo>();
const MAX_CACHE_ENTRIES = 10;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function getCachedVideo(key: string): CachedVideo | null {
  const entry = videoCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
    videoCache.delete(key);
    return null;
  }
  return entry;
}

function setCachedVideo(key: string, video: CachedVideo): void {
  if (videoCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = videoCache.keys().next().value;
    if (firstKey) videoCache.delete(firstKey);
  }
  videoCache.set(key, video);
}

// ── Helpers ──

function getVideoConfig() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const provider = process.env[VIDEO_CONFIG.providerEnvVar]?.trim();
  const model = process.env[VIDEO_CONFIG.modelEnvVar]?.trim();
  return { apiKey, provider, model };
}

function isVideoConfigured(): boolean {
  const { apiKey, provider, model } = getVideoConfig();
  return Boolean(apiKey && provider === "veo" && model);
}

export async function POST(request: NextRequest) {
  try {
    logMediaDiagnosticsOnce();

    const body = await request.json();
    const { action } = body;

    if (action === "generate") {
      return handleGenerate(body);
    } else if (action === "poll") {
      return handlePoll(body);
    }

    return NextResponse.json(
      { success: false, error: "Invalid action. Use 'generate' or 'poll'." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[media/video] Unexpected error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ── Generate: start async video generation ──

async function handleGenerate(body: {
  prompt?: string;
  imageBase64?: string;
}) {
  const { prompt } = body;
  if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
    return NextResponse.json(
      { success: false, error: "Missing video prompt" },
      { status: 400 }
    );
  }

  const { apiKey, provider, model } = getVideoConfig();

  if (!isVideoConfigured() || !apiKey || !model) {
    return NextResponse.json(
      createMediaFailureBody(
        createMediaIssue({
          code: "video_not_configured",
          kind: "configuration",
          provider: "veo",
          title: "Video generation is not configured",
          message:
            "Set GOOGLE_VIDEO_PROVIDER=veo and GOOGLE_VIDEO_MODEL to a supported Veo model, along with GEMINI_API_KEY, to enable short video generation.",
          actions: [
            "Set GOOGLE_VIDEO_PROVIDER=veo in .env.local",
            "Set GOOGLE_VIDEO_MODEL to a supported Veo model (e.g., veo-3.0-generate-preview)",
            "Ensure GEMINI_API_KEY is set",
          ],
        }),
        "storyboard"
      ),
      { status: 500 }
    );
  }

  if (process.env.NODE_ENV === "development") {
    console.info(`[media/video] Generate request (provider=${provider}, model=${model}, prompt length=${prompt.length})`);
  }

  try {
    const endpoint = `${VIDEO_CONFIG.generativeLanguageBaseUrl}/models/${model}:generateVideos?key=${apiKey}`;

    const requestBody: Record<string, unknown> = {
      instances: [
        {
          prompt: `Create a short cinematic motion clip for a documentary scene. Smooth camera movement, dramatic lighting, no text overlays. Scene: ${prompt.trim()}`,
        },
      ],
      generationConfig: {
        videoDuration: `${VIDEO_CONFIG.durationSeconds}s`,
      },
    };

    // If a reference image is provided, include it
    if (body.imageBase64) {
      (requestBody.instances as Record<string, unknown>[])[0].image = {
        bytesBase64Encoded: body.imageBase64,
      };
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(VIDEO_CONFIG.requestTimeoutMs),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");

      if (process.env.NODE_ENV === "development") {
        console.warn(`[media/video] Generate failed (HTTP ${response.status}):`, detail.slice(0, 300));
      }

      return NextResponse.json(
        createMediaFailureBody(
          createMediaIssue({
            code: response.status === 404
              ? "video_model_not_found"
              : response.status === 403
              ? "video_permission_denied"
              : "video_generation_failed",
            kind: response.status === 404 ? "provider" : response.status === 403 ? "permission" : "provider",
            provider: "veo",
            title: response.status === 404
              ? `Video model "${model}" was not found`
              : response.status === 403
              ? "Video generation permission denied"
              : "Video generation request failed",
            message: response.status === 404
              ? `The configured video model "${model}" is not available. Check GOOGLE_VIDEO_MODEL.`
              : response.status === 403
              ? "Access denied. Verify your API key has Veo access in your Google Cloud project."
              : `Video generation returned HTTP ${response.status}.`,
            actions: [
              "Verify GOOGLE_VIDEO_MODEL is set to a supported Veo model.",
              "Confirm GEMINI_API_KEY belongs to a project with Veo access.",
              "Restart the dev server after changing environment variables.",
            ],
            detail: detail.slice(0, 300),
          }),
          "storyboard"
        ),
        { status: response.status === 404 || response.status === 403 ? 500 : 503 }
      );
    }

    const data = await response.json();

    // Veo returns an operation name for async polling
    const operationName = data?.name;
    if (operationName) {
      if (process.env.NODE_ENV === "development") {
        console.info(`[media/video] Operation started: ${operationName}`);
      }
      return NextResponse.json({
        success: true,
        status: "queued",
        operationName,
      });
    }

    // Some models might return video inline (future-proofing)
    const videoData = extractVideoFromResponse(data);
    if (videoData) {
      setCachedVideo(prompt.trim(), { ...videoData, timestamp: Date.now() });
      return NextResponse.json({
        success: true,
        status: "ready",
        videoBase64: videoData.videoBase64,
        mimeType: videoData.mimeType,
      });
    }

    return NextResponse.json(
      createMediaFailureBody(
        createMediaIssue({
          code: "video_unexpected_response",
          kind: "provider",
          provider: "veo",
          title: "Unexpected video generation response",
          message: "The API responded but returned neither an operation name nor video data.",
          actions: ["Check server logs for the raw API response.", "Verify the model supports video generation."],
          detail: JSON.stringify(data).slice(0, 300),
        }),
        "storyboard"
      ),
      { status: 502 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[media/video] Generate error:", message);
    return NextResponse.json(
      createMediaFailureBody(
        createMediaIssue({
          code: "video_network_error",
          kind: "temporary",
          provider: "veo",
          title: "Video generation network error",
          message: `Failed to reach the video API: ${message}`,
          actions: ["Check network connectivity.", "Try again in a moment."],
        }),
        "storyboard"
      ),
      { status: 503 }
    );
  }
}

// ── Poll: check async operation status ──

async function handlePoll(body: { operationName?: string }) {
  const { operationName } = body;
  if (!operationName || typeof operationName !== "string") {
    return NextResponse.json(
      { success: false, error: "Missing operationName" },
      { status: 400 }
    );
  }

  const { apiKey } = getVideoConfig();
  if (!apiKey) {
    return NextResponse.json(
      { success: false, error: "GEMINI_API_KEY is not set" },
      { status: 500 }
    );
  }

  try {
    const endpoint = `${VIDEO_CONFIG.generativeLanguageBaseUrl}/${operationName}?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: "GET",
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      if (process.env.NODE_ENV === "development") {
        console.warn(`[media/video] Poll failed (HTTP ${response.status}):`, detail.slice(0, 200));
      }
      return NextResponse.json({
        success: true,
        status: "generating",
        message: `Poll returned HTTP ${response.status}, will retry.`,
      });
    }

    const data = await response.json();

    // Check if operation is still running
    if (data.done === false || (!data.done && !data.response)) {
      const metadata = data.metadata || {};
      if (process.env.NODE_ENV === "development") {
        console.info(`[media/video] Still generating... (${JSON.stringify(metadata).slice(0, 100)})`);
      }
      return NextResponse.json({
        success: true,
        status: "generating",
      });
    }

    // Operation is done — extract video
    if (data.done === true || data.response) {
      const responsePayload = data.response || data;
      const videoData = extractVideoFromResponse(responsePayload);
      if (videoData) {
        if (process.env.NODE_ENV === "development") {
          console.info(`[media/video] Video ready (${(videoData.videoBase64.length / 1024).toFixed(0)} KB)`);
        }
        return NextResponse.json({
          success: true,
          status: "ready",
          videoBase64: videoData.videoBase64,
          mimeType: videoData.mimeType,
        });
      }

      // Done but no video data — check for error
      if (data.error) {
        console.warn("[media/video] Operation completed with error:", data.error);
        return NextResponse.json({
          success: false,
          status: "failed",
          error: data.error.message || "Video generation failed",
        });
      }

      return NextResponse.json({
        success: false,
        status: "failed",
        error: "Operation completed but no video data was returned.",
      });
    }

    // Ambiguous state — treat as still generating
    return NextResponse.json({
      success: true,
      status: "generating",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[media/video] Poll error:", message);
    return NextResponse.json({
      success: true,
      status: "generating",
      message: `Poll error: ${message}`,
    });
  }
}

// ── Extract video data from various response shapes ──

function extractVideoFromResponse(
  data: Record<string, unknown>
): { videoBase64: string; mimeType: string } | null {
  // Shape 1: generatedVideos array (Veo via generateVideos)
  const generatedVideos = data?.generatedVideos as { video?: { uri?: string; bytesBase64Encoded?: string }; mimeType?: string }[] | undefined;
  if (Array.isArray(generatedVideos) && generatedVideos.length > 0) {
    const first = generatedVideos[0];
    if (first?.video?.bytesBase64Encoded) {
      return {
        videoBase64: first.video.bytesBase64Encoded,
        mimeType: first.mimeType || "video/mp4",
      };
    }
  }

  // Shape 2: candidates with inlineData (Gemini-style)
  const candidates = data?.candidates as { content?: { parts?: { inlineData?: { data: string; mimeType: string } }[] } }[] | undefined;
  if (Array.isArray(candidates)) {
    for (const candidate of candidates) {
      const parts = candidate?.content?.parts;
      if (Array.isArray(parts)) {
        for (const part of parts) {
          if (part?.inlineData?.data && part.inlineData.mimeType?.startsWith("video/")) {
            return {
              videoBase64: part.inlineData.data,
              mimeType: part.inlineData.mimeType,
            };
          }
        }
      }
    }
  }

  // Shape 3: predictions array (Vertex AI style)
  const predictions = data?.predictions as { bytesBase64Encoded?: string; mimeType?: string }[] | undefined;
  if (Array.isArray(predictions) && predictions.length > 0) {
    const first = predictions[0];
    if (first?.bytesBase64Encoded) {
      return {
        videoBase64: first.bytesBase64Encoded,
        mimeType: first.mimeType || "video/mp4",
      };
    }
  }

  return null;
}
