"use client";

import { useState, useEffect, useCallback, useRef, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { FileText, Film, Zap, AlertTriangle, ImagePlus } from "lucide-react";
import {
  Header,
  LoadingState,
  WorldSummary,
  DivergencePointSection,
  TimelineSection,
  ConsequencesSection,
  ScenesSection,
  RegionsSection,
  WorldMap,
  ScrollReveal,
  ChatPanel,
  DocumentaryMode,
} from "@/components";
import { useNarrationSequencer } from "@/hooks/useNarrationSequencer";
import { useSceneImages } from "@/hooks/useSceneImages";
import { useHeroVideo } from "@/hooks/useHeroVideo";
import { examplePrompts, sectionAnchors } from "@/lib/constants";
import type { SimulationResult } from "@/types/simulation";

function SectionNav() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" }
    );
    sectionAnchors.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <motion.nav
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.5 }}
      className="sticky top-24 self-start flex flex-col gap-1"
    >
      {sectionAnchors.map(({ id, label, icon }) => (
        <a
          key={id}
          href={`#${id}`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
          }}
          className={`group flex items-center gap-2 px-2.5 py-1.5 rounded-lg transition-all text-xs ${
            active === id
              ? "bg-gold/15 text-gold border border-gold/25"
              : "text-muted/60 hover:text-muted hover:bg-navy-light/50 border border-transparent"
          }`}
        >
          <span className="text-sm">{icon}</span>
          <span className="whitespace-nowrap">{label}</span>
        </a>
      ))}
    </motion.nav>
  );
}

function SimulateContent() {
  const searchParams = useSearchParams();
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [viewMode, setViewMode] = useState<"static" | "documentary">("documentary");
  const resultsRef = useRef<HTMLDivElement>(null);

  // Narration sequencer — always created but only active in documentary mode
  const sequencer = useNarrationSequencer(result);

  // Progressive scene image generation
  const scenesList = useMemo(() => result?.scenes ?? [], [result?.scenes]);
  const {
    images: sceneImages,
    isGenerating: isGeneratingImages,
    readyCount: imageReadyCount,
    issue: imageIssue,
  } =
    useSceneImages(scenesList);

  // Hero video generation for the most cinematic scene
  const heroVideo = useHeroVideo(!!result);

  // Find the hero scene (first scene with isHeroScene flag, else index 0)
  const heroSceneIndex = useMemo(() => {
    if (!result) return 0;
    const idx = result.scenes.findIndex((s) => s.isHeroScene);
    return idx >= 0 ? idx : 0;
  }, [result]);

  // Trigger hero video generation when the hero scene image is ready
  useEffect(() => {
    if (!result || heroVideo.state.status !== "idle") return;
    const heroScene = result.scenes[heroSceneIndex];
    if (!heroScene) return;
    const img = sceneImages.get(heroSceneIndex);
    // Generate once the scene image is ready (or after a short delay if no image)
    if (img?.status === "ready" && img.url) {
      heroVideo.generate(heroScene.imagePrompt, img.url);
    }
  }, [result, heroSceneIndex, sceneImages, heroVideo]);

  // Enriched result: merge generated image URLs into scenes
  const enrichedResult = useMemo(() => {
    if (!result) return null;
    if (sceneImages.size === 0) return result;
    return {
      ...result,
      scenes: result.scenes.map((scene, i) => {
        const img = sceneImages.get(i);
        if (img?.status === "ready" && img.url) {
          return { ...scene, imageUrl: img.url };
        }
        return scene;
      }),
    };
  }, [result, sceneImages]);

  const runSimulation = useCallback(async (question: string) => {
    if (!question.trim()) return;
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: question.trim() }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setResult(data.data);
      } else {
        setError(data.error || "Something went wrong. Please try again.");
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (result && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) {
      setPrompt(q);
      runSimulation(q);
    }
  }, [searchParams, runSimulation]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runSimulation(prompt);
  }

  return (
    <div className="app-shell bg-background bg-grid">
      <Header />

      <main className="page-grid py-6 sm:py-10">
        {/* Input Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <div className="flex items-center gap-3 mb-1">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-gradient-gold">
              What if…?
            </h1>
          </div>
          <p className="text-sm text-muted/70 mb-6">
            Pose an alternate history question and CHRONOS will simulate a
            complete divergent timeline.
          </p>

          <form onSubmit={handleSubmit} className="relative">
            <div className="flex gap-2.5 p-1.5 rounded-2xl border border-navy-lighter/40 bg-surface/30 backdrop-blur-md shadow-lg shadow-black/20">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="What if the Roman Empire never fell?"
                className="flex-1 bg-transparent border-0 px-4 py-3 text-foreground placeholder-muted/40 focus:outline-none text-base"
                disabled={isLoading}
              />
              <button
                type="submit"
                disabled={isLoading || !prompt.trim()}
                className="btn-primary px-7 py-3 rounded-xl"
              >
                <Zap className="w-4 h-4" />
                {isLoading ? "Simulating…" : "Simulate"}
              </button>
            </div>
          </form>

          {/* Quick prompt pills */}
          <AnimatePresence>
            {!result && !isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mt-4 flex flex-wrap gap-2"
              >
                {examplePrompts.slice(0, 4).map((ep, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setPrompt(ep);
                      runSimulation(ep);
                    }}
                    className="text-xs px-3.5 py-1.5 rounded-full border border-navy-lighter/30 text-muted/60 hover:text-gold hover:border-gold/25 hover:bg-gold/[0.04] transition-all"
                  >
                    {ep}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Error state */}
        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 mb-8"
          >
            <p className="text-red-400 text-sm font-medium flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" /> {error}</p>
            <button
              onClick={() => runSimulation(prompt)}
              className="mt-3 text-xs text-red-400 underline hover:text-red-300"
            >
              Retry
            </button>
          </motion.div>
        )}

        {/* Loading state */}
        {isLoading && <LoadingState />}

        {/* Results */}
        {result && !isLoading && (
          <motion.div
            ref={resultsRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
          >
            {/* Mode toggle + image gen status */}
            <div className="toolbar-grid mb-8">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-surface/50 border border-navy-lighter/40 backdrop-blur-sm w-fit">
                <button
                  onClick={() => setViewMode("static")}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium font-display transition-all ${
                    viewMode === "static"
                      ? "bg-navy-light text-gold border border-gold/20 shadow-sm shadow-gold/5"
                      : "text-muted/60 hover:text-foreground border border-transparent"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> Full Report
                </button>
                <button
                  onClick={() => setViewMode("documentary")}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium font-display transition-all ${
                    viewMode === "documentary"
                      ? "bg-navy-light text-gold border border-gold/20 shadow-sm shadow-gold/5"
                      : "text-muted/60 hover:text-foreground border border-transparent"
                  }`}
                >
                  <Film className="w-3.5 h-3.5" /> Documentary
                </button>
              </div>

              {/* Image generation status */}
              {result.scenes.length > 0 && (
                <div className="flex flex-col items-start sm:items-end gap-2 justify-self-start sm:justify-self-end">
                  <div className="flex items-center gap-2 text-[10px] text-muted/60 font-mono tracking-wider">
                    {isGeneratingImages && (
                      <motion.div
                        className="w-1.5 h-1.5 rounded-full bg-gold"
                        animate={{ opacity: [1, 0.3, 1] }}
                        transition={{ duration: 1.2, repeat: Infinity }}
                      />
                    )}
                    <span>
                      {isGeneratingImages
                        ? `Generating images… ${imageReadyCount}/${result.scenes.length}`
                        : imageReadyCount > 0
                        ? `${imageReadyCount}/${result.scenes.length} images ready`
                        : "Scene placeholders active"}
                    </span>
                  </div>
                  {imageIssue && (
                    <div className="max-w-sm rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-right">
                      <p className="text-[11px] text-amber-200/80 font-medium">
                        {imageIssue.title}
                      </p>
                      <p className="text-[10px] text-amber-100/60 mt-1 leading-relaxed">
                        {imageIssue.message}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Documentary Mode */}
            {viewMode === "documentary" && enrichedResult && (
              <DocumentaryMode
                result={enrichedResult}
                sequencer={sequencer}
                heroSceneIndex={heroSceneIndex}
                heroVideoUrl={heroVideo.state.videoUrl}
                heroVideoStatus={heroVideo.state.status}
              />
            )}

            {/* Static (original) Mode */}
            {viewMode === "static" && enrichedResult && (
              <div className="results-grid">
                {/* Side navigation — visible on xl */}
                <div className="hidden xl:block">
                  <SectionNav />
                </div>

                <div>
                  {enrichedResult.divergencePoint && (
                    <ScrollReveal>
                      <DivergencePointSection
                        divergence={enrichedResult.divergencePoint}
                      />
                    </ScrollReveal>
                  )}

                  <ScrollReveal delay={0.1}>
                    <WorldSummary
                      title={enrichedResult.title}
                      premise={enrichedResult.premise}
                      summary={enrichedResult.summary}
                    />
                  </ScrollReveal>

                  <ScrollReveal delay={0.1}>
                    <TimelineSection events={enrichedResult.timeline} />
                  </ScrollReveal>

                  <ScrollReveal delay={0.1}>
                    <ConsequencesSection consequences={enrichedResult.consequences} />
                  </ScrollReveal>

                  <ScrollReveal delay={0.1}>
                    <ScenesSection scenes={enrichedResult.scenes} sceneImages={sceneImages} />
                  </ScrollReveal>

                  <ScrollReveal delay={0.1}>
                    <RegionsSection regions={enrichedResult.regions} />
                  </ScrollReveal>

                  <ScrollReveal delay={0.15}>
                    <WorldMap regions={enrichedResult.regions} />
                  </ScrollReveal>

                  <ScrollReveal delay={0.1}>
                    <ChatPanel simulation={enrichedResult} />
                  </ScrollReveal>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </div>
  );
}

export default function SimulatePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background bg-grid flex items-center justify-center">
          <LoadingState />
        </div>
      }
    >
      <SimulateContent />
    </Suspense>
  );
}
