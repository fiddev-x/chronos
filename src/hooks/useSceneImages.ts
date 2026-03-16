/**
 * useSceneImages — progressively generates images for simulation scenes.
 *
 * After a SimulationResult loads, this hook generates images one-by-one
 * using /api/media/image. The hero scene (index 0) is generated first.
 *
 * Returns a Map<sceneIndex, SceneImageState> that components use to
 * display loading shimmers, generated images, or polished placeholders.
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { isMediaFailureResponse } from "@/types/media";
import type { Scene } from "@/types/simulation";
import type { MediaIssue } from "@/types/media";

export interface SceneImageState {
  status: "idle" | "loading" | "ready" | "error";
  /** Data URL or blob URL for the generated image */
  url?: string;
  /** Error message if generation failed */
  error?: string;
}

export interface UseSceneImagesReturn {
  /** Map of scene index → image state */
  images: Map<number, SceneImageState>;
  /** Generate image for a specific scene */
  generateOne: (index: number) => void;
  /** Generate images for all scenes (sequentially) */
  generateAll: () => void;
  /** Whether any image is currently being generated */
  isGenerating: boolean;
  /** Number of images successfully generated */
  readyCount: number;
  /** Last structured issue returned by the image API */
  issue: MediaIssue | null;
}

export function useSceneImages(scenes: Scene[]): UseSceneImagesReturn {
  const [images, setImages] = useState<Map<number, SceneImageState>>(new Map());
  const [isGenerating, setIsGenerating] = useState(false);
  const [issue, setIssue] = useState<MediaIssue | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const isGeneratingRef = useRef(false);
  const scenesRef = useRef(scenes);
  scenesRef.current = scenes;

  // Track scene identity by joining titles — stable across re-renders
  const scenesKey = scenes.map((s) => s.title).join("|");

  // Reset when scenes actually change
  useEffect(() => {
    if (scenes.length === 0) return;
    abortRef.current?.abort();
    abortRef.current = null;
    isGeneratingRef.current = false;
    setImages(new Map());
    setIsGenerating(false);
    setIssue(null);
  }, [scenesKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateImage = useCallback(
    (index: number, state: SceneImageState) => {
      setImages((prev) => {
        const next = new Map(prev);
        next.set(index, state);
        return next;
      });
    },
    []
  );

  const generateOne = useCallback(
    async (index: number) => {
      const scene = scenesRef.current[index];
      if (!scene?.imagePrompt) return;

      // Read current state via setter to avoid stale closure
      let shouldSkip = false;
      setImages((prev) => {
        const current = prev.get(index);
        if (current?.status === "loading" || current?.status === "ready") {
          shouldSkip = true;
        }
        return prev;
      });
      if (shouldSkip) return;

      updateImage(index, { status: "loading" });

      try {
        const res = await fetch("/api/media/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: scene.imagePrompt }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          setIssue(isMediaFailureResponse(data) ? data.issue ?? null : null);
          updateImage(index, {
            status: "error",
            error:
              isMediaFailureResponse(data) && data.issue?.message
                ? data.issue.message
                : `HTTP ${res.status}`,
          });
          return;
        }

        const data = await res.json();
        if (data.success && data.imageBase64) {
          const dataUrl = `data:${data.mimeType || "image/png"};base64,${data.imageBase64}`;
          updateImage(index, { status: "ready", url: dataUrl });
          setIssue(null);
        } else {
          updateImage(index, {
            status: "error",
            error: data.error || "Generation failed",
          });
        }
      } catch (err) {
        updateImage(index, {
          status: "error",
          error: err instanceof Error ? err.message : "Network error",
        });
      }
    },
    [updateImage]
  );

  const generateAll = useCallback(async () => {
    // Use ref to guard against concurrent calls (avoids stale closure on state)
    if (isGeneratingRef.current) return;
    isGeneratingRef.current = true;
    setIsGenerating(true);

    // Capture controller locally — the ref can be nulled by the reset effect
    // while this async function is mid-loop, so we must never read abortRef
    // inside the loop body.
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    const currentScenes = scenesRef.current;

    if (process.env.NODE_ENV === "development") {
      console.info(
        `[useSceneImages] Starting image generation for ${currentScenes.length} scenes`
      );
    }

    // Generate hero scene (index 0) first, then the rest
    const order = [0, ...Array.from({ length: currentScenes.length - 1 }, (_, i) => i + 1)];

    let consecutiveFailures = 0;

    for (const i of order) {
      if (signal.aborted) break;

      // Stop trying if the API is persistently failing
      if (consecutiveFailures >= 2) {
        console.warn("[useSceneImages] Aborting — 2 consecutive failures, image API may be unavailable");
        break;
      }

      const scene = currentScenes[i];
      if (!scene?.imagePrompt) continue;

      updateImage(i, { status: "loading" });

      try {
        const res = await fetch("/api/media/image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: scene.imagePrompt }),
          signal,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          const structuredIssue = isMediaFailureResponse(data)
            ? data.issue ?? null
            : null;

          if (process.env.NODE_ENV === "development") {
            console.warn(
              `[useSceneImages] Scene ${i} failed (HTTP ${res.status}):`,
              structuredIssue?.code || "unknown",
              structuredIssue?.message || ""
            );
          }

          setIssue(structuredIssue);
          updateImage(i, {
            status: "error",
            error: structuredIssue?.message || `HTTP ${res.status}`,
          });
          consecutiveFailures++;
          continue;
        }

        const data = await res.json();
        if (data.success && data.imageBase64) {
          const dataUrl = `data:${data.mimeType || "image/png"};base64,${data.imageBase64}`;
          updateImage(i, { status: "ready", url: dataUrl });
          setIssue(null);
          consecutiveFailures = 0;

          if (process.env.NODE_ENV === "development") {
            console.info(
              `[useSceneImages] Scene ${i} ready (${(data.imageBase64.length / 1024).toFixed(0)} KB, ${data.cached ? "cached" : data.provider})`
            );
          }
        } else {
          updateImage(i, { status: "error", error: data.error || "Failed" });
          consecutiveFailures++;
        }
      } catch (err) {
        if (signal.aborted) break;
        updateImage(i, {
          status: "error",
          error: err instanceof Error ? err.message : "Network error",
        });
        consecutiveFailures++;
      }

      // Small delay between requests to avoid rate limiting
      if (!signal.aborted) {
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    isGeneratingRef.current = false;
    setIsGenerating(false);
  }, [updateImage]);

  // Auto-generate images when scenes appear or change
  useEffect(() => {
    if (scenes.length === 0) return;

    const timer = setTimeout(() => {
      generateAll();
    }, 1500);
    return () => clearTimeout(timer);
  }, [scenesKey, generateAll]); // eslint-disable-line react-hooks/exhaustive-deps

  const readyCount = Array.from(images.values()).filter(
    (s) => s.status === "ready"
  ).length;

  return { images, generateOne, generateAll, isGenerating, readyCount, issue };
}
