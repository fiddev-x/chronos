"use client";

/**
 * DocumentaryMode — the main orchestrator component for CHRONOS Live
 * Documentary Narration. Renders an interleaved narrative stream where
 * timeline events, scene cards, region highlights and consequence panels
 * appear in the exact order the narration speaks them, creating a
 * truly cinematic multimodal storytelling experience.
 */

import { useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Film } from "lucide-react";
import type { SimulationResult } from "@/types/simulation";
import type { NarrationSequencer } from "@/hooks/useNarrationSequencer";
import type { NarrationStep } from "@/lib/narration";
import NarrationControls from "./NarrationControls";
import WorldSummary from "./WorldSummary";
import DivergencePointSection from "./DivergencePointSection";
import WorldMap from "./WorldMap";
import ChatPanel from "./ChatPanel";
import HeroVideoPlayer from "./HeroVideoPlayer";
import type { HeroVideoStatus } from "@/hooks/useHeroVideo";

interface DocumentaryModeProps {
  result: SimulationResult;
  sequencer: NarrationSequencer;
  heroSceneIndex?: number;
  heroVideoUrl?: string;
  heroVideoStatus?: HeroVideoStatus;
}

/* ── Smooth entrance wrapper ── */

function Reveal({
  visible,
  children,
  id,
  autoScroll = true,
}: {
  visible: boolean;
  children: React.ReactNode;
  id?: string;
  autoScroll?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (visible && autoScroll && ref.current) {
      const timer = setTimeout(() => {
        ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [visible, autoScroll]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={ref}
          id={id}
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ── Inline cards for narrative stream ── */

const categoryConfig: Record<
  string,
  { icon: string; label: string; gradient: string; accent: string }
> = {
  politics: {
    icon: "🏛️",
    label: "Politics & Governance",
    gradient: "from-blue-500/10 to-transparent",
    accent: "text-blue-400",
  },
  technology: {
    icon: "⚙️",
    label: "Science & Technology",
    gradient: "from-emerald-500/10 to-transparent",
    accent: "text-emerald-400",
  },
  culture: {
    icon: "🎭",
    label: "Culture & Society",
    gradient: "from-purple-500/10 to-transparent",
    accent: "text-purple-400",
  },
  economy: {
    icon: "📊",
    label: "Economy & Trade",
    gradient: "from-amber-500/10 to-transparent",
    accent: "text-amber-400",
  },
};

/** Single timeline event card within the narrative stream */
function StreamTimelineCard({
  event,
  isActive,
}: {
  event: SimulationResult["timeline"][number];
  isActive: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.5 }}
      className={`relative flex items-start gap-4 ${
        isActive ? "narration-active-step" : ""
      }`}
    >
      {/* Timeline node */}
      <div className="flex flex-col items-center shrink-0">
        <motion.div
          className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
            isActive
              ? "border-gold bg-gold/20 glow-gold-strong"
              : "border-gold/40 bg-background"
          }`}
          animate={isActive ? { scale: [1, 1.1, 1] } : {}}
          transition={
            isActive ? { duration: 1.5, repeat: Infinity } : undefined
          }
        >
          <span className="text-[9px] font-mono font-bold text-gold leading-none text-center">
            {event.year.length > 6 ? event.year.slice(0, 6) : event.year}
          </span>
        </motion.div>
      </div>
      {/* Card */}
      <div
        className={`flex-1 card-surface p-5 transition-all duration-500 ${
          isActive ? "border-gold/30 bg-gold/5" : ""
        }`}
      >
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs font-mono px-2 py-0.5 rounded bg-gold/10 text-gold/70 border border-gold/15">
            {event.year}
          </span>
        </div>
        <h3 className="text-[15px] font-semibold text-foreground mb-1.5">
          {event.event}
        </h3>
        <p className="text-sm text-muted leading-relaxed">{event.impact}</p>
      </div>
    </motion.div>
  );
}

/** Inline scene card within the narrative stream */
function StreamSceneCard({
  scene,
  sceneIndex,
  totalScenes,
  isActive,
}: {
  scene: SimulationResult["scenes"][number];
  sceneIndex: number;
  totalScenes: number;
  isActive: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6 }}
      className={`card-highlight overflow-hidden ${
        isActive ? "ring-2 ring-gold/30" : ""
      }`}
    >
      <div className="relative h-44 sm:h-56">
        {scene.imageUrl ? (
          <img
            src={scene.imageUrl}
            alt={scene.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full scene-image-placeholder relative">
            <div className="absolute inset-0 bg-gradient-to-br from-navy-light/80 via-transparent to-gold/5" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-gold/[0.06] flex items-center justify-center border border-gold/10 mx-auto">
                  <Film className="w-5 h-5 text-gold/25" />
                </div>
                <p className="text-xs text-muted mt-2 font-mono">
                  SCENE {String(sceneIndex + 1).padStart(2, "0")} /{" "}
                  {String(totalScenes).padStart(2, "0")}
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#0e1520] via-[#0e1520]/80 to-transparent p-5 pt-12">
          <p className="section-label text-[10px] mb-1">
            <span>🎬</span> Cinematic Moment
          </p>
          <h3 className="text-lg font-bold text-foreground drop-shadow-lg">
            {scene.title}
          </h3>
        </div>
      </div>
      <div className="p-5">
        <p className="text-sm text-foreground/80 leading-relaxed">
          {scene.description}
        </p>
      </div>
    </motion.div>
  );
}

/** Inline region card within the narrative stream */
function StreamRegionCard({
  region,
  isActive,
}: {
  region: SimulationResult["regions"][number];
  isActive: boolean;
}) {
  const importance = region.importance ?? "moderate";
  const importanceColors: Record<string, string> = {
    high: "border-orange-500/30 bg-orange-500/5",
    medium: "border-blue-400/25 bg-blue-400/5",
    low: "border-gray-400/20 bg-gray-400/5",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`card-surface p-5 flex items-start gap-4 ${
        isActive ? "narration-active-step" : ""
      } ${importanceColors[importance] || importanceColors.medium}`}
    >
      <div className="shrink-0 w-10 h-10 rounded-full bg-gold/10 border border-gold/20 flex items-center justify-center text-lg">
        🌍
      </div>
      <div className="flex-1 min-w-0">
        <p className="section-label text-[10px] mb-0.5">
          <span>🌐</span> Regional Impact
        </p>
        <h4 className="text-sm font-semibold text-foreground mb-1">
          {region.name}
        </h4>
        <p className="text-sm text-muted leading-relaxed">{region.change}</p>
      </div>
      <span
        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
          importance === "high"
            ? "text-orange-400 border-orange-500/30 bg-orange-500/10"
            : importance === "medium"
            ? "text-blue-400 border-blue-400/20 bg-blue-400/5"
            : "text-gray-400 border-gray-400/20 bg-gray-400/5"
        }`}
      >
        {importance}
      </span>
    </motion.div>
  );
}

/** Inline consequence card within the narrative stream */
function StreamConsequenceCard({
  categoryKey,
  items,
  isActive,
}: {
  categoryKey: string;
  items: string[];
  isActive: boolean;
}) {
  const config = categoryConfig[categoryKey] ?? categoryConfig.politics;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`card-surface overflow-hidden ${
        isActive ? "narration-active-step" : ""
      }`}
    >
      <div
        className={`bg-gradient-to-r ${config.gradient} px-5 py-3 border-b border-navy-lighter/50`}
      >
        <h3
          className={`text-sm font-semibold flex items-center gap-2 ${config.accent}`}
        >
          <span className="text-lg">{config.icon}</span> {config.label}
        </h3>
      </div>
      <div className="p-4">
        <ul className="space-y-2">
          {items.map((item, j) => (
            <motion.li
              key={j}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: j * 0.06, duration: 0.4 }}
              className="text-sm text-foreground/80 flex items-start gap-2"
            >
              <span
                className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${config.accent} bg-current opacity-50`}
              />
              <span className="leading-relaxed">{item}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

/* ── Narrative Stream ── */

/**
 * Renders narration steps as a single interleaved stream. Timeline events,
 * scenes, region highlights, and consequence panels appear in the exact
 * order the narrator speaks them — no separate section blocks.
 */
function NarrativeStream({
  result,
  steps,
  currentStepIndex,
}: {
  result: SimulationResult;
  steps: NarrationStep[];
  currentStepIndex: number;
}) {
  const lastCardRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the latest card
  useEffect(() => {
    if (lastCardRef.current) {
      const timer = setTimeout(() => {
        lastCardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [currentStepIndex]);

  // Only render steps that have been revealed (up to currentStepIndex)
  // Filter for stream kinds only (skip title, premise, divergence, summary — handled separately)
  const streamKinds = new Set([
    "timeline-event",
    "scene",
    "region",
    "consequences",
  ]);
  const visibleStreamSteps = steps
    .slice(0, currentStepIndex + 1)
    .filter((s) => streamKinds.has(s.kind));

  if (visibleStreamSteps.length === 0) return null;

  return (
    <section className="mb-12">
      <div className="section-divider" />
      <p className="section-label">
        <span>🎞️</span> Narrative Timeline
      </p>

      {/* Vertical connecting line for the stream */}
      <div className="relative">
        <div className="absolute left-[19px] top-0 bottom-0 w-[2px] bg-gradient-to-b from-gold/30 via-gold/15 to-gold/5" />

        <div className="space-y-5 pl-0">
          {visibleStreamSteps.map((step, vi) => {
            const isLast = vi === visibleStreamSteps.length - 1;
            const isCurrentStep =
              steps.indexOf(step) === currentStepIndex;

            return (
              <div
                key={step.id}
                ref={isLast ? lastCardRef : undefined}
              >
                {step.kind === "timeline-event" &&
                  step.index !== undefined &&
                  result.timeline[step.index] && (
                    <StreamTimelineCard
                      event={result.timeline[step.index]}
                      isActive={isCurrentStep}
                    />
                  )}

                {step.kind === "scene" && step.index !== undefined &&
                  result.scenes[step.index] && (
                  <div className="ml-14">
                    <StreamSceneCard
                      scene={result.scenes[step.index]}
                      sceneIndex={step.index}
                      totalScenes={result.scenes.length}
                      isActive={isCurrentStep}
                    />
                  </div>
                )}

                {step.kind === "region" && step.index !== undefined &&
                  result.regions[step.index] && (
                  <div className="ml-14">
                    <StreamRegionCard
                      region={result.regions[step.index]}
                      isActive={isCurrentStep}
                    />
                  </div>
                )}

                {step.kind === "consequences" && step.consequenceKey && (
                  <div className="ml-14">
                    <StreamConsequenceCard
                      categoryKey={step.consequenceKey}
                      items={
                        result.consequences[
                          step.consequenceKey as keyof typeof result.consequences
                        ]
                      }
                      isActive={isCurrentStep}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ── Main Component ── */

export default function DocumentaryMode({
  result,
  sequencer,
  heroSceneIndex = 0,
  heroVideoUrl,
  heroVideoStatus = "idle",
}: DocumentaryModeProps) {
  const { state, steps } = sequencer;
  const isActive = state.status !== "idle";

  // Highlighted regions for the persistent map
  const highlightedRegionsList = useMemo(
    () => result.regions.filter((r) => state.highlightedRegions.has(r.name)),
    [result.regions, state.highlightedRegions]
  );

  // Scroll to top when narration starts
  const controlsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status === "playing" && state.currentStepIndex === 0) {
      controlsRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [state.status, state.currentStepIndex]);

  return (
    <div className="space-y-0">
      {/* Narration controls — always visible */}
      <div ref={controlsRef} className="mb-8">
        <NarrationControls sequencer={sequencer} />
      </div>

      {isActive && (
        <div className="space-y-0">
          {/* Title + Premise + Summary */}
          <Reveal visible={state.titleVisible}>
            <WorldSummary
              title={result.title}
              premise={result.premise}
              summary={state.summaryVisible ? result.summary : ""}
            />
          </Reveal>

          {/* Divergence Point */}
          {result.divergencePoint && (
            <Reveal visible={state.divergenceVisible}>
              <DivergencePointSection
                divergence={result.divergencePoint}
              />
            </Reveal>
          )}

          {/* Hero cinematic moment — real video clip or Ken Burns fallback */}
          {result.scenes.length > 0 && state.divergenceVisible && (
            <Reveal visible={true}>
              <div className="my-6">
                <HeroVideoPlayer
                  scene={result.scenes[heroSceneIndex]}
                  imageUrl={result.scenes[heroSceneIndex]?.imageUrl || undefined}
                  videoUrl={heroVideoUrl}
                  videoStatus={heroVideoStatus}
                  isActive={state.status === "playing"}
                  autoPlay
                />
              </div>
            </Reveal>
          )}

          {/* ★ Interleaved narrative stream — the core documentary experience */}
          <NarrativeStream
            result={result}
            steps={steps}
            currentStepIndex={state.currentStepIndex}
          />

          {/* Persistent world map — updates as regions are highlighted */}
          {highlightedRegionsList.length > 0 && (
            <Reveal
              visible={highlightedRegionsList.length > 0}
              autoScroll={false}
            >
              <WorldMap regions={highlightedRegionsList} />
            </Reveal>
          )}

          {/* Chat / Finale */}
          <Reveal visible={state.finaleVisible}>
            <ChatPanel simulation={result} />
          </Reveal>
        </div>
      )}
    </div>
  );
}
