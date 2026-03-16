import { GoogleAuth } from "google-auth-library";
import { IMAGE_CONFIG, TTS_CONFIG } from "@/lib/mediaConfig";
import {
  createMediaFailureBody,
  createMediaIssue,
  resolveGoogleApplicationCredentials,
} from "@/lib/mediaDiagnostics";
import type { MediaFailureResponse, MediaIssue } from "@/types/media";

const GOOGLE_CLOUD_SCOPE = "https://www.googleapis.com/auth/cloud-platform";

export interface TtsAuthConfig {
  endpoint: string;
  headers: HeadersInit;
  authMode: "service-account" | "api-key";
}

export interface ImageGenerationSuccess {
  ok: true;
  provider: "gemini" | "imagen";
  imageBase64: string;
  mimeType: string;
}

export interface ImageGenerationFailure {
  ok: false;
  provider: "gemini" | "imagen";
  issue: MediaIssue;
  tripCircuit: boolean;
}

export type ImageGenerationResult =
  | ImageGenerationSuccess
  | ImageGenerationFailure;

export async function getGoogleAccessToken(): Promise<string | null> {
  const credentials = resolveGoogleApplicationCredentials();
  if (!credentials.exists) {
    return null;
  }

  const auth = new GoogleAuth({ scopes: [GOOGLE_CLOUD_SCOPE] });
  const client = await auth.getClient();
  const accessToken = await client.getAccessToken();
  const token = typeof accessToken === "string" ? accessToken : accessToken?.token;
  return token || null;
}

export async function getTtsAuthConfig(): Promise<
  | { ok: true; value: TtsAuthConfig }
  | { ok: false; failure: MediaFailureResponse }
> {
  const accessToken = await getGoogleAccessToken().catch((error) => {
    console.warn("[media/tts] Failed to load Google service-account token:", error);
    return null;
  });

  if (accessToken) {
    return {
      ok: true,
      value: {
        endpoint: TTS_CONFIG.endpoint,
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        authMode: "service-account",
      },
    };
  }

  const cloudApiKey = process.env.GOOGLE_CLOUD_API_KEY?.trim();
  if (cloudApiKey) {
    return {
      ok: true,
      value: {
        endpoint: `${TTS_CONFIG.endpoint}?key=${cloudApiKey}`,
        headers: {},
        authMode: "api-key",
      },
    };
  }

  return {
    ok: false,
    failure: createMediaFailureBody(
      createMediaIssue({
        code: "tts_not_configured",
        kind: "configuration",
        provider: "google-cloud-tts",
        title: "Google Cloud TTS is not configured",
        message:
          "CHRONOS could not find Google Cloud credentials for text-to-speech. Browser speech and captions will be used instead.",
        actions: [
          "Set GOOGLE_APPLICATION_CREDENTIALS to a valid service-account JSON file, or set GOOGLE_CLOUD_API_KEY.",
          "Enable the Cloud Text-to-Speech API in the intended Google Cloud project.",
          "Verify billing is enabled for that project.",
          "Do not rely on GEMINI_API_KEY for Google Cloud TTS authentication.",
        ],
      }),
      "browser-speech"
    ),
  };
}

function buildGeminiImageEndpoint(model: string): string {
  const baseUrl =
    process.env.GOOGLE_GENERATIVE_LANGUAGE_API_BASE?.trim() ||
    IMAGE_CONFIG.generativeLanguageBaseUrl;
  return `${baseUrl}/models/${model}:generateContent`;
}

function buildImagenEndpoint(model: string, project: string, location: string): string {
  return `https://${location}-aiplatform.googleapis.com/${IMAGE_CONFIG.vertexApiVersion}/projects/${project}/locations/${location}/publishers/google/models/${model}:predict`;
}

export async function generateWithGeminiNativeImage(
  prompt: string
): Promise<ImageGenerationResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GOOGLE_IMAGE_GEMINI_MODEL?.trim();

  if (!apiKey || !model) {
    return {
      ok: false,
      provider: "gemini",
      issue: createMediaIssue({
        code: "image_gemini_not_configured",
        kind: "configuration",
        provider: "gemini-native-image",
        title: "Gemini image generation is not configured",
        message:
          "Set both GEMINI_API_KEY and GOOGLE_IMAGE_GEMINI_MODEL to enable native Gemini image generation.",
        actions: [
          "Set GEMINI_API_KEY in .env.local.",
          `Set ${IMAGE_CONFIG.geminiModelEnvVar} to a currently supported Gemini image-capable model.`,
          "Do not hardcode stale model IDs in source code; keep them in environment configuration.",
        ],
      }),
      tripCircuit: false,
    };
  }

  const response = await fetch(`${buildGeminiImageEndpoint(model)}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `Generate a highly detailed cinematic image based on this description. Do not include any text overlay. Create a photorealistic or epic historical painting style image:\n\n${prompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["IMAGE", "TEXT"],
      },
    }),
    signal: AbortSignal.timeout(IMAGE_CONFIG.timeoutMs),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    return {
      ok: false,
      provider: "gemini",
      issue: createMediaIssue({
        code:
          response.status === 404
            ? "image_gemini_model_not_found"
            : response.status === 403
            ? "image_gemini_permission_denied"
            : "image_gemini_request_failed",
        kind:
          response.status === 404
            ? "provider"
            : response.status === 403
            ? "permission"
            : "provider",
        provider: "gemini-native-image",
        title:
          response.status === 404
            ? "Gemini image model was not found"
            : response.status === 403
            ? "Gemini image generation permission denied"
            : "Gemini image generation failed",
        message:
          response.status === 404
            ? `The configured Gemini image model \"${model}\" is not available on the current API endpoint.`
            : response.status === 403
            ? "Gemini image generation was rejected by Google. Check API access and project permissions."
            : "Gemini image generation returned an unexpected error.",
        actions: [
          `Verify ${IMAGE_CONFIG.geminiModelEnvVar} is set to a currently supported Gemini image-capable model.`,
          "Confirm GEMINI_API_KEY belongs to a project with access to the selected Gemini image model.",
          "If the model was recently changed, restart the dev server to reload environment variables.",
        ],
        detail: detail.slice(0, 300),
      }),
      tripCircuit: response.status === 403 || response.status === 404,
    };
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts;

  if (parts) {
    for (const part of parts) {
      if (part.inlineData?.data) {
        return {
          ok: true,
          provider: "gemini",
          imageBase64: part.inlineData.data,
          mimeType: part.inlineData.mimeType || "image/png",
        };
      }
    }
  }

  return {
    ok: false,
    provider: "gemini",
    issue: createMediaIssue({
      code: "image_gemini_no_image_data",
      kind: "provider",
      provider: "gemini-native-image",
      title: "Gemini image generation returned no image data",
      message:
        "The model responded, but no inline image payload was present in the response.",
      actions: [
        "Verify the selected Gemini model actually supports image output.",
        "Switch to a documented image-capable model in GOOGLE_IMAGE_GEMINI_MODEL.",
      ],
    }),
    tripCircuit: false,
  };
}

export async function generateWithImagen(
  prompt: string
): Promise<ImageGenerationResult> {
  const model = process.env.GOOGLE_IMAGE_IMAGEN_MODEL?.trim();
  const project = process.env.GOOGLE_VERTEX_PROJECT?.trim();
  const location = process.env.GOOGLE_VERTEX_LOCATION?.trim();
  const accessToken = await getGoogleAccessToken().catch((error) => {
    console.warn("[media/image] Failed to load Google service-account token:", error);
    return null;
  });

  if (!model || !project || !location || !accessToken) {
    return {
      ok: false,
      provider: "imagen",
      issue: createMediaIssue({
        code: "image_imagen_not_configured",
        kind: "configuration",
        provider: "vertex-imagen",
        title: "Imagen is not configured",
        message:
          "Imagen requires Vertex AI configuration plus service-account credentials. CHRONOS will fall back to placeholders when this provider is unavailable.",
        actions: [
          "Set GOOGLE_APPLICATION_CREDENTIALS to a valid service-account JSON file.",
          "Set GOOGLE_VERTEX_PROJECT and GOOGLE_VERTEX_LOCATION.",
          `Set ${IMAGE_CONFIG.imagenModelEnvVar} to a currently supported Imagen model on Vertex AI.`,
        ],
      }),
      tripCircuit: false,
    };
  }

  const response = await fetch(buildImagenEndpoint(model, project, location), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: {
        sampleCount: 1,
        aspectRatio: IMAGE_CONFIG.aspectRatio,
        personGeneration: "allow_all",
      },
    }),
    signal: AbortSignal.timeout(IMAGE_CONFIG.timeoutMs),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    return {
      ok: false,
      provider: "imagen",
      issue: createMediaIssue({
        code:
          response.status === 404
            ? "image_imagen_model_not_found"
            : response.status === 403
            ? "image_imagen_permission_denied"
            : "image_imagen_request_failed",
        kind:
          response.status === 404
            ? "provider"
            : response.status === 403
            ? "permission"
            : "provider",
        provider: "vertex-imagen",
        title:
          response.status === 404
            ? "Imagen model was not found"
            : response.status === 403
            ? "Imagen permission denied"
            : "Imagen request failed",
        message:
          response.status === 404
            ? `The configured Imagen model \"${model}\" was not found on Vertex AI.`
            : response.status === 403
            ? "Vertex AI rejected the Imagen request. Check IAM, API enablement, and billing for the selected project."
            : "Imagen returned an unexpected error.",
        actions: [
          `Verify ${IMAGE_CONFIG.imagenModelEnvVar} is set to a currently supported Imagen model.`,
          "Confirm Vertex AI API is enabled and billing is active for GOOGLE_VERTEX_PROJECT.",
          "Ensure the configured service account has Vertex AI permissions in the selected project.",
        ],
        detail: detail.slice(0, 300),
      }),
      tripCircuit: response.status === 403 || response.status === 404,
    };
  }

  const data = await response.json();
  const prediction = data?.predictions?.[0];

  if (prediction?.bytesBase64Encoded) {
    return {
      ok: true,
      provider: "imagen",
      imageBase64: prediction.bytesBase64Encoded,
      mimeType: prediction.mimeType || "image/png",
    };
  }

  return {
    ok: false,
    provider: "imagen",
    issue: createMediaIssue({
      code: "image_imagen_no_image_data",
      kind: "provider",
      provider: "vertex-imagen",
      title: "Imagen returned no image data",
      message:
        "Vertex AI responded to the Imagen request, but the response did not include image bytes.",
      actions: [
        "Verify the selected Imagen model supports image generation in the configured region.",
        "Review the Vertex AI response payload in the server logs for provider-specific details.",
      ],
    }),
    tripCircuit: false,
  };
}