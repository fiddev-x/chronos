/**
 * Text-to-Speech API route for CHRONOS.
 *
 * Generates realistic AI narration audio using Google Cloud TTS.
 * Falls back gracefully — if TTS is unavailable, the client uses
 * browser speech synthesis instead.
 *
 * Supports multiple voice presets for documentary narration.
 * Server-side in-memory cache for demo performance.
 *
 * Supports either service-account credentials via GOOGLE_APPLICATION_CREDENTIALS
 * or a dedicated GOOGLE_CLOUD_API_KEY.
 */

import { NextRequest, NextResponse } from "next/server";
import {
  TTS_CONFIG,
  VOICE_PRESETS,
  DEFAULT_VOICE_PRESET,
  hashText,
} from "@/lib/mediaConfig";
import {
  createMediaFailureBody,
  createMediaIssue,
  logMediaDiagnosticsOnce,
} from "@/lib/mediaDiagnostics";
import { getTtsAuthConfig } from "@/lib/mediaProviders";
import type { TtsAuthConfig } from "@/lib/mediaProviders";
import type { MediaIssue } from "@/types/media";
import type { VoiceId } from "@/lib/mediaConfig";

// ── Server-side TTS cache ──

interface CachedAudio {
  audioBase64: string;
  mimeType: string;
  timestamp: number;
}

const ttsCache = new Map<string, CachedAudio>();

// ── Circuit breaker: skip API calls after persistent failures ──
interface CircuitState {
  open: boolean;
  openUntil: number;
  lastIssue: MediaIssue | null;
}

const circuitState: CircuitState = {
  open: false,
  openUntil: 0,
  lastIssue: null,
};

const CIRCUIT_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

function isCircuitOpen(): boolean {
  if (!circuitState.open) return false;
  if (Date.now() > circuitState.openUntil) {
    circuitState.open = false;
    circuitState.lastIssue = null;
    return false;
  }
  return true;
}

function tripCircuit(issue: MediaIssue): void {
  circuitState.open = true;
  circuitState.openUntil = Date.now() + CIRCUIT_COOLDOWN_MS;
  circuitState.lastIssue = issue;
  console.warn(
    `[media/tts] Circuit breaker tripped for 5 minutes due to ${issue.code}: ${issue.message}`
  );
}

function getCircuitFailure() {
  const rootIssue = circuitState.lastIssue;
  return createMediaFailureBody(
    createMediaIssue({
      code: "tts_temporarily_disabled",
      kind: "temporary",
      provider: "google-cloud-tts",
      title: "Google Cloud TTS temporarily disabled",
      message: rootIssue
        ? `Google Cloud TTS was temporarily disabled after repeated failures: ${rootIssue.message}`
        : "Google Cloud TTS was temporarily disabled after repeated failures.",
      actions: rootIssue?.actions || [
        "Wait for the cooldown to expire, or fix the underlying configuration issue and retry.",
      ],
      retryAfterMs: Math.max(0, circuitState.openUntil - Date.now()),
      detail: rootIssue?.detail,
    }),
    "browser-speech"
  );
}

function getCached(key: string): CachedAudio | null {
  const entry = ttsCache.get(key);
  if (!entry) return null;
  // Expire after 1 hour
  if (Date.now() - entry.timestamp > 60 * 60 * 1000) {
    ttsCache.delete(key);
    return null;
  }
  return entry;
}

function setCached(key: string, audio: CachedAudio): void {
  if (ttsCache.size >= TTS_CONFIG.maxCacheEntries) {
    const firstKey = ttsCache.keys().next().value;
    if (firstKey) ttsCache.delete(firstKey);
  }
  ttsCache.set(key, audio);
}

// ── API Route ──

export async function POST(request: NextRequest) {
  try {
    logMediaDiagnosticsOnce();

    const body = await request.json();
    const { text, voiceId } = body as { text?: string; voiceId?: VoiceId };

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: "Missing text" },
        { status: 400 }
      );
    }

    const authConfig = await getTtsAuthConfig();
    if (!authConfig.ok) {
      return NextResponse.json(authConfig.failure, { status: 500 });
    }

    // Resolve voice
    const preset =
      VOICE_PRESETS[
        Object.keys(VOICE_PRESETS).find(
          (k) => VOICE_PRESETS[k].id === voiceId
        ) || DEFAULT_VOICE_PRESET
      ];

    const voiceName = voiceId || preset.id;

    // Check cache (keyed by text + voice)
    const cacheKey = hashText(`${voiceName}:${text.trim()}`);
    const cached = getCached(cacheKey);
    if (cached) {
      return NextResponse.json({
        success: true,
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        cached: true,
      });
    }

    // Circuit breaker: skip if API recently failed persistently
    if (isCircuitOpen()) {
      return NextResponse.json(getCircuitFailure(), { status: 503 });
    }

    // Call Google Cloud TTS
    const ttsResult = await callGoogleTTS(
      authConfig.value,
      text.trim(),
      voiceName,
      preset.ssmlGender
    );

    if (ttsResult.ok) {
      setCached(cacheKey, { ...ttsResult, timestamp: Date.now() });
      return NextResponse.json({
        success: true,
        audioBase64: ttsResult.audioBase64,
        mimeType: ttsResult.mimeType,
        cached: false,
      });
    }

    if (ttsResult.tripCircuit) {
      tripCircuit(ttsResult.issue);
    }

    console.warn(
      `[media/tts] ${ttsResult.issue.code}: ${ttsResult.issue.message}`,
      ttsResult.issue.detail || ""
    );

    return NextResponse.json(
      createMediaFailureBody(ttsResult.issue, "browser-speech"),
      { status: ttsResult.issue.kind === "temporary" ? 503 : 502 }
    );
  } catch (error) {
    console.error("[media/tts] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "TTS failed",
      },
      { status: 500 }
    );
  }
}

// ── Google Cloud TTS call ──

async function callGoogleTTS(
  authConfig: TtsAuthConfig,
  text: string,
  voiceName: string,
  ssmlGender: string
): Promise<
  | { ok: true; audioBase64: string; mimeType: string }
  | { ok: false; issue: MediaIssue; tripCircuit: boolean }
> {
  try {
    const response = await fetch(authConfig.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authConfig.headers,
      },
      body: JSON.stringify({
        input: { text },
        voice: {
          languageCode: "en-US",
          name: voiceName,
          ssmlGender,
        },
        audioConfig: {
          audioEncoding: TTS_CONFIG.audioEncoding,
          speakingRate: TTS_CONFIG.speakingRate,
          pitch: TTS_CONFIG.pitch,
          effectsProfileId: ["headphone-class-device"],
        },
      }),
      signal: AbortSignal.timeout(TTS_CONFIG.timeoutMs),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      const status = response.status;

      console.error(
        `[media/tts] HTTP ${status} from Google Cloud TTS (auth: ${authConfig.authMode}):`,
        errText.slice(0, 500)
      );

      const statusMap: Record<number, { code: string; kind: MediaIssue["kind"]; title: string; message: string }> = {
        401: {
          code: "tts_auth_invalid",
          kind: "permission",
          title: "Google Cloud TTS authentication failed",
          message: `Google rejected the credentials (HTTP 401). The ${authConfig.authMode} token may be expired, revoked, or the service account may lack permissions.`,
        },
        403: {
          code: "tts_permission_denied",
          kind: "permission",
          title: "Google Cloud TTS permission denied",
          message: "Google rejected the SynthesizeSpeech request. Check API enablement, billing, credentials, and the selected project.",
        },
        404: {
          code: "tts_not_found",
          kind: "provider",
          title: "Google Cloud TTS endpoint not found",
          message: "The Google Cloud TTS endpoint or selected voice could not be resolved.",
        },
        429: {
          code: "tts_rate_limited",
          kind: "temporary",
          title: "Google Cloud TTS rate limited",
          message: "Too many TTS requests. CHRONOS will use browser speech synthesis while the rate limit cools down.",
        },
      };

      const mapped = statusMap[status] || {
        code: "tts_request_failed",
        kind: "provider" as const,
        title: `Google Cloud TTS error (HTTP ${status})`,
        message: `Google Cloud TTS returned HTTP ${status}.`,
      };

      return {
        ok: false,
        issue: createMediaIssue({
          ...mapped,
          provider: "google-cloud-tts",
          actions: [
            "Enable the Cloud Text-to-Speech API in the target Google Cloud project.",
            "Verify billing is enabled for that project.",
            "Confirm GOOGLE_APPLICATION_CREDENTIALS or GOOGLE_CLOUD_API_KEY is loaded correctly.",
            "Make sure your credentials point at the intended Google Cloud project.",
          ],
          detail: `HTTP ${status}: ${errText.slice(0, 500)}`,
        }),
        tripCircuit: status === 401 || status === 403 || status === 404,
      };
    }

    const data = await response.json();
    if (data?.audioContent) {
      return {
        ok: true,
        audioBase64: data.audioContent,
        mimeType: "audio/mpeg",
      };
    }

    return {
      ok: false,
      issue: createMediaIssue({
        code: "tts_no_audio_content",
        kind: "provider",
        provider: "google-cloud-tts",
        title: "Google Cloud TTS returned no audio",
        message:
          "Google Cloud TTS responded successfully, but no audioContent field was returned.",
        actions: [
          "Verify the selected voice exists for the configured project and region.",
          "Review the Google Cloud response payload in server logs for additional context.",
        ],
      }),
      tripCircuit: false,
    };
  } catch (error) {
    return {
      ok: false,
      issue: createMediaIssue({
        code: "tts_network_error",
        kind: "temporary",
        provider: "google-cloud-tts",
        title: "Google Cloud TTS request error",
        message:
          error instanceof Error ? error.message : "The TTS request failed before Google returned a response.",
        actions: [
          "Check network connectivity and retry.",
          "If the problem persists, inspect the server logs for the full stack trace.",
        ],
      }),
      tripCircuit: false,
    };
  }
}
