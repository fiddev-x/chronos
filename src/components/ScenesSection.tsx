"use client";

import { useState, useRef } from "react";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { Film, ChevronRight } from "lucide-react";
import type { Scene } from "@/types/simulation";
import type { SceneImageState } from "@/hooks/useSceneImages";

interface ScenesSectionProps {
  scenes: Scene[];
  /** Map of scene index → image generation state (from useSceneImages) */
  sceneImages?: Map<number, SceneImageState>;
}

function SceneCard({
  scene,
  index,
  imageState,
}: {
  scene: Scene;
  index: number;
  imageState?: SceneImageState;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const [expanded, setExpanded] = useState(false);
  const hasImage = scene.imageUrl && scene.imageUrl.length > 0;
  const isImageLoading = imageState?.status === "loading";

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay: index * 0.1, duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="group card-surface overflow-hidden card-hover"
    >
      {/* Image area */}
      <div className="relative h-52 overflow-hidden">
        {hasImage ? (
          <img
            src={scene.imageUrl}
            alt={scene.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : isImageLoading ? (
          /* Loading shimmer */
          <div className="w-full h-full relative bg-navy-light">
            <div className="absolute inset-0 shimmer" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <motion.div
                  className="w-12 h-12 rounded-full border-2 border-gold/30 border-t-gold mx-auto"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                />
                <p className="text-[10px] text-muted/50 mt-3 font-mono tracking-wider">
                  GENERATING…
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full h-full scene-image-placeholder relative">
            {/* Cinematic gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-navy-light/90 via-navy-lighter/30 to-gold/[0.04]" />
            {/* Scene number */}
            <div className="absolute top-4 left-4 z-10">
              <span className="text-[9px] font-mono px-2 py-1 rounded bg-gold/10 text-gold/50 border border-gold/15 tracking-widest">
                SCENE {String(index + 1).padStart(2, "0")}
              </span>
            </div>
            {/* Center icon */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-14 h-14 rounded-full bg-gold/[0.06] backdrop-blur-sm flex items-center justify-center border border-gold/10">
                <Film className="w-6 h-6 text-gold/25" />
              </div>
            </div>
          </div>
        )}

        {/* Bottom gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#060810] to-transparent" />

        {/* Title overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-5 z-10">
          <h3 className="text-lg font-semibold text-foreground/95 drop-shadow-lg tracking-tight">
            {scene.title}
          </h3>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-3">
        <p className="text-sm text-foreground/70 leading-relaxed">
          {scene.description}
        </p>

        {/* Expandable image prompt */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1.5 text-xs text-gold/40 hover:text-gold/70 transition-colors"
        >
          <motion.span
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronRight className="w-3 h-3" />
          </motion.span>
          {expanded ? "Hide" : "View"} image prompt
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="text-xs text-muted/60 italic bg-navy/40 rounded-lg p-3 border border-navy-lighter/30">
                <p className="font-mono leading-relaxed">{scene.imagePrompt}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export default function ScenesSection({
  scenes,
  sceneImages,
}: ScenesSectionProps) {
  const [activeScene, setActiveScene] = useState(0);

  return (
    <section id="scenes" className="mb-14">
      <div className="section-divider" />
      <p className="section-label">
        <Film className="w-3.5 h-3.5" /> Cinematic Moments
      </p>
      <h2 className="font-display text-2xl font-bold text-foreground mb-2 tracking-tight">
        Historical Scenes
      </h2>
      <p className="text-sm text-muted/60 mb-10">
        Key dramatic moments from this alternate timeline, visualized as cinematic stills.
      </p>

      {/* Featured scene spotlight */}
      <div className="mb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeScene}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="card-highlight overflow-hidden"
          >
            <div className="relative h-64 sm:h-80 md:h-96">
              {scenes[activeScene]?.imageUrl ? (
                <img
                  src={scenes[activeScene].imageUrl}
                  alt={scenes[activeScene].title}
                  className="w-full h-full object-cover"
                />
              ) : sceneImages?.get(activeScene)?.status === "loading" ? (
                <div className="w-full h-full relative bg-navy-light">
                  <div className="absolute inset-0 shimmer" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <motion.div
                        className="w-14 h-14 rounded-full border-2 border-gold/30 border-t-gold mx-auto"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                      />
                      <p className="text-xs text-muted/60 mt-3 font-mono tracking-wider">
                        GENERATING SCENE…
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full scene-image-placeholder relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-navy-light/80 via-transparent to-gold/[0.04]" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <Film className="w-10 h-10 text-gold/20 mx-auto" />
                      <p className="text-xs text-muted/40 mt-3 font-mono tracking-wider">
                        SCENE {String(activeScene + 1).padStart(2, "0")} / {String(scenes.length).padStart(2, "0")}
                      </p>
                    </div>
                  </div>
                </div>
              )}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#060810] via-[#060810]/80 to-transparent p-8 pt-24">
                <h3 className="text-2xl font-bold text-foreground/95 mb-2 drop-shadow-lg font-display tracking-tight">
                  {scenes[activeScene]?.title}
                </h3>
                <p className="text-sm text-foreground/70 leading-relaxed max-w-2xl">
                  {scenes[activeScene]?.description}
                </p>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Scene selector */}
        <div className="flex gap-2 mt-4 overflow-x-auto pb-2">
          {scenes.map((scene, i) => (
            <button
              key={i}
              onClick={() => setActiveScene(i)}
              className={`flex-shrink-0 px-4 py-2.5 rounded-lg text-xs font-medium transition-all ${
                i === activeScene
                  ? "bg-gold/10 text-gold border border-gold/25 shadow-sm shadow-gold/5"
                  : "bg-surface/40 text-muted/50 border border-navy-lighter/30 hover:text-foreground hover:border-gold/15"
              }`}
            >
              Scene {i + 1}: {scene.title.length > 20 ? scene.title.slice(0, 20) + "…" : scene.title}
            </button>
          ))}
        </div>
      </div>

      {/* Scene grid */}
      <div className="scene-grid">
        {scenes.map((scene, i) => (
          <SceneCard
            key={i}
            scene={scene}
            index={i}
            imageState={sceneImages?.get(i)}
          />
        ))}
      </div>
    </section>
  );
}
