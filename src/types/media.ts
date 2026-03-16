export type MediaIssueKind =
  | "configuration"
  | "authentication"
  | "permission"
  | "provider"
  | "temporary";

export type MediaFallbackMode =
  | "browser-speech"
  | "captions"
  | "scene-placeholder"
  | "storyboard";

export interface MediaIssue {
  code: string;
  kind: MediaIssueKind;
  provider: string;
  title: string;
  message: string;
  actions: string[];
  retryAfterMs?: number;
  detail?: string;
}

export interface MediaFailureResponse {
  success: false;
  error: string;
  issue?: MediaIssue;
  fallback?: MediaFallbackMode;
}

export interface MediaProviderDiagnostic {
  provider: string;
  configured: boolean;
  status: "ready" | "disabled" | "misconfigured";
  message: string;
}

export interface MediaDiagnosticsSummary {
  tts: {
    configured: boolean;
    authMode: "service-account" | "api-key" | "none";
    message: string;
    warnings: string[];
  };
  image: {
    providers: MediaProviderDiagnostic[];
  };
  video: {
    configured: boolean;
    provider: string;
    message: string;
  };
}

export function isMediaFailureResponse(
  value: unknown
): value is MediaFailureResponse {
  return Boolean(
    value &&
      typeof value === "object" &&
      "success" in value &&
      (value as { success?: unknown }).success === false
  );
}