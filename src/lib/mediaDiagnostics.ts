import { existsSync } from "node:fs";
import path from "node:path";
import { IMAGE_CONFIG, VIDEO_CONFIG } from "@/lib/mediaConfig";
import type {
  MediaDiagnosticsSummary,
  MediaIssue,
  MediaFallbackMode,
  MediaFailureResponse,
  MediaProviderDiagnostic,
} from "@/types/media";

let hasLoggedDiagnostics = false;

export function resolveGoogleApplicationCredentials(): {
  configuredPath: string | null;
  resolvedPath: string | null;
  exists: boolean;
} {
  const configuredPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim() || null;
  if (!configuredPath) {
    return { configuredPath: null, resolvedPath: null, exists: false };
  }

  const resolvedPath = path.isAbsolute(configuredPath)
    ? configuredPath
    : path.resolve(process.cwd(), configuredPath);

  return {
    configuredPath,
    resolvedPath,
    exists: existsSync(resolvedPath),
  };
}

function createImageProviderDiagnostic(
  provider: string,
  configured: boolean,
  message: string
): MediaProviderDiagnostic {
  return {
    provider,
    configured,
    status: configured ? "ready" : "misconfigured",
    message,
  };
}

export function createMediaIssue(params: {
  code: string;
  kind: MediaIssue["kind"];
  provider: string;
  title: string;
  message: string;
  actions: string[];
  retryAfterMs?: number;
  detail?: string;
}): MediaIssue {
  return params;
}

export function createMediaFailureBody(
  issue: MediaIssue,
  fallback: MediaFallbackMode
): MediaFailureResponse {
  return {
    success: false,
    error: issue.title,
    issue,
    fallback,
  };
}

export function getMediaDiagnosticsSummary(): MediaDiagnosticsSummary {
  const credentials = resolveGoogleApplicationCredentials();
  const hasCloudApiKey = Boolean(process.env.GOOGLE_CLOUD_API_KEY?.trim());
  const hasGeminiApiKey = Boolean(process.env.GEMINI_API_KEY?.trim());

  const ttsWarnings: string[] = [];
  let ttsAuthMode: MediaDiagnosticsSummary["tts"]["authMode"] = "none";
  let ttsMessage = "Google Cloud TTS is not configured.";

  if (credentials.configuredPath && !credentials.exists) {
    ttsWarnings.push(
      `GOOGLE_APPLICATION_CREDENTIALS points to a missing file: ${credentials.configuredPath}`
    );
  }

  if (credentials.exists) {
    ttsAuthMode = "service-account";
    ttsMessage = "Google Cloud TTS will authenticate with GOOGLE_APPLICATION_CREDENTIALS.";
  } else if (hasCloudApiKey) {
    ttsAuthMode = "api-key";
    ttsMessage = "Google Cloud TTS will authenticate with GOOGLE_CLOUD_API_KEY.";
  } else if (hasGeminiApiKey) {
    ttsWarnings.push(
      "GEMINI_API_KEY is present, but it cannot authenticate Google Cloud Text-to-Speech."
    );
  }

  const geminiImageModel = process.env.GOOGLE_IMAGE_GEMINI_MODEL?.trim();
  const imagenModel = process.env.GOOGLE_IMAGE_IMAGEN_MODEL?.trim();
  const vertexProject = process.env.GOOGLE_VERTEX_PROJECT?.trim();
  const vertexLocation = process.env.GOOGLE_VERTEX_LOCATION?.trim();

  const imageProviders: MediaProviderDiagnostic[] = [
    createImageProviderDiagnostic(
      "gemini-native-image",
      Boolean(hasGeminiApiKey && geminiImageModel),
      hasGeminiApiKey && geminiImageModel
        ? `Configured via ${IMAGE_CONFIG.geminiModelEnvVar}.`
        : `Set GEMINI_API_KEY and ${IMAGE_CONFIG.geminiModelEnvVar} to enable Gemini native image generation.`
    ),
    createImageProviderDiagnostic(
      "vertex-imagen",
      Boolean(credentials.exists && vertexProject && vertexLocation && imagenModel),
      credentials.exists && vertexProject && vertexLocation && imagenModel
        ? `Configured via ${IMAGE_CONFIG.imagenModelEnvVar} on Vertex AI.`
        : `Set GOOGLE_APPLICATION_CREDENTIALS, GOOGLE_VERTEX_PROJECT, GOOGLE_VERTEX_LOCATION, and ${IMAGE_CONFIG.imagenModelEnvVar} to enable Imagen.`
    ),
  ];

  const videoProvider = process.env[VIDEO_CONFIG.providerEnvVar]?.trim() || "none";
  const videoModel = process.env[VIDEO_CONFIG.modelEnvVar]?.trim();
  const videoConfigured = Boolean(
    videoProvider !== "none" &&
      videoModel &&
      credentials.exists &&
      vertexProject &&
      vertexLocation
  );

  return {
    tts: {
      configured: ttsAuthMode !== "none",
      authMode: ttsAuthMode,
      message: ttsMessage,
      warnings: ttsWarnings,
    },
    image: {
      providers: imageProviders,
    },
    video: {
      configured: videoConfigured,
      provider: videoProvider,
      message: videoConfigured
        ? `Video provider ${videoProvider} is configured.`
        : "Video generation is not configured; CHRONOS will use the animated storyboard fallback.",
    },
  };
}

export function logMediaDiagnosticsOnce(): void {
  if (process.env.NODE_ENV !== "development" || hasLoggedDiagnostics) {
    return;
  }

  hasLoggedDiagnostics = true;
  const diagnostics = getMediaDiagnosticsSummary();
  const imageSummary = diagnostics.image.providers
    .map((provider) => `${provider.provider}=${provider.status}`)
    .join(", ");

  console.info(
    "[media/diagnostics]",
    JSON.stringify(
      {
        tts: {
          configured: diagnostics.tts.configured,
          authMode: diagnostics.tts.authMode,
          warnings: diagnostics.tts.warnings,
        },
        image: imageSummary,
        video: diagnostics.video.message,
      },
      null,
      2
    )
  );
}