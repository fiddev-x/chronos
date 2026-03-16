/**
 * Media service configuration for CHRONOS.
 * Centralizes API endpoints, model names, voice settings, and feature flags.
 *
 * All media features degrade gracefully: if a service is unavailable,
 * the app falls back to polished visual/audio placeholders.
 */

// ── Image Generation ──

export const IMAGE_CONFIG = {
  /** Provider order when multiple image backends are configured */
  providerOrder: ["gemini", "imagen"] as const,
  /** Generative Language base URL for Gemini native image generation */
  generativeLanguageBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
  /** Vertex AI API version used for Imagen predict calls */
  vertexApiVersion: "v1",
  /** Env var that selects the Gemini image-capable model */
  geminiModelEnvVar: "GOOGLE_IMAGE_GEMINI_MODEL",
  /** Env var that selects the Imagen model on Vertex AI */
  imagenModelEnvVar: "GOOGLE_IMAGE_IMAGEN_MODEL",
  /** Default aspect ratio for scene images */
  aspectRatio: "16:9" as const,
  /** Maximum images to cache server-side */
  maxCacheEntries: 30,
  /** Timeout for image generation requests (ms) */
  timeoutMs: 45_000,
} as const;

// ── Text-to-Speech ──

export const TTS_CONFIG = {
  /** Google Cloud TTS REST endpoint */
  endpoint: "https://texttospeech.googleapis.com/v1/text:synthesize",
  /** Audio encoding */
  audioEncoding: "MP3" as const,
  /** Speaking rate (0.25-4.0, slightly slow for documentary gravitas) */
  speakingRate: 0.92,
  /** Pitch adjustment (-20.0 to 20.0) */
  pitch: -1.0,
  /** Maximum TTS utterances to cache server-side */
  maxCacheEntries: 60,
  /** Timeout for TTS requests (ms) */
  timeoutMs: 10_000,
} as const;

// ── Video Generation ──

export const VIDEO_CONFIG = {
  /** Env var that selects the video provider, for example "veo" */
  providerEnvVar: "GOOGLE_VIDEO_PROVIDER",
  /** Env var that selects the video model */
  modelEnvVar: "GOOGLE_VIDEO_MODEL",
  /** Poll interval for long-running video generation operations (ms) */
  pollIntervalMs: 4_000,
  /** Maximum polling duration before giving up (ms) */
  maxPollDurationMs: 5 * 60 * 1000,
  /** Timeout for the initial generation request (ms) */
  requestTimeoutMs: 30_000,
  /** Generative Language base URL for Veo via Gemini API */
  generativeLanguageBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
  /** Default video duration in seconds (Veo supports 5-8s) */
  durationSeconds: 5,
} as const;

/** Available voice presets for the narrator */
export type VoiceId =
  | "en-US-Studio-O"
  | "en-US-Studio-Q"
  | "en-US-Neural2-D"
  | "en-US-Neural2-F"
  | "en-US-Neural2-J"
  | "en-US-Wavenet-D"
  | "en-US-Wavenet-F";

export interface VoicePreset {
  id: VoiceId;
  label: string;
  description: string;
  /** SSML gender for the TTS API */
  ssmlGender: "MALE" | "FEMALE";
}

export const VOICE_PRESETS: Record<string, VoicePreset> = {
  narrator: {
    id: "en-US-Studio-O",
    label: "Documentary Narrator",
    description: "Authoritative female studio voice",
    ssmlGender: "FEMALE",
  },
  warm: {
    id: "en-US-Studio-Q",
    label: "Warm Narrator",
    description: "Warm male studio voice",
    ssmlGender: "MALE",
  },
  neural: {
    id: "en-US-Neural2-D",
    label: "Neural Male",
    description: "Natural neural male voice",
    ssmlGender: "MALE",
  },
  neuralFemale: {
    id: "en-US-Neural2-F",
    label: "Neural Female",
    description: "Natural neural female voice",
    ssmlGender: "FEMALE",
  },
  journalist: {
    id: "en-US-Neural2-J",
    label: "Journalist",
    description: "Journalistic male voice",
    ssmlGender: "MALE",
  },
};

/** Default voice preset key */
export const DEFAULT_VOICE_PRESET = "narrator";

// ── Helpers ──

/** Simple string hash for cache keys */
export function hashText(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}
