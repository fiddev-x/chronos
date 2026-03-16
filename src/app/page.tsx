"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Zap,
  CalendarClock,
  Film,
  Globe2,
  MessageCircle,
  Sparkles,
  ChevronRight,
  Play,
  Compass,
  Radio,
  Layers,
} from "lucide-react";
import ChronosLogo from "@/components/ChronosLogo";
import { featuredPrompts, examplePrompts } from "@/lib/constants";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.12,
      duration: 0.7,
      ease: [0.25, 0.46, 0.45, 0.94] as const,
    },
  }),
};

const featureHighlights = [
  {
    icon: CalendarClock,
    label: "Dynamic Timelines",
    desc: "AI-generated chains of cause and effect across decades",
  },
  {
    icon: Film,
    label: "Scene Visualization",
    desc: "Cinematic stills rendered for key historical moments",
  },
  {
    icon: Globe2,
    label: "World Mapping",
    desc: "Interactive regional impact across the alternate globe",
  },
  {
    icon: Radio,
    label: "Documentary Narration",
    desc: "AI-voiced narration of your alternate history",
  },
  {
    icon: MessageCircle,
    label: "Deep Exploration",
    desc: "Ask follow-up questions and explore further",
  },
  {
    icon: Layers,
    label: "Consequence Engine",
    desc: "Political, cultural, economic ripple effects modeled",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [activeCarousel, setActiveCarousel] = useState(0);
  const [inputPrompt, setInputPrompt] = useState("");

  const nextSlide = useCallback(() => {
    setActiveCarousel((prev) => (prev + 1) % featuredPrompts.length);
  }, []);

  useEffect(() => {
    const timer = setInterval(nextSlide, 5000);
    return () => clearInterval(timer);
  }, [nextSlide]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inputPrompt.trim()) {
      router.push(`/simulate?q=${encodeURIComponent(inputPrompt.trim())}`);
    }
  }

  return (
    <div className="relative min-h-dvh grid grid-rows-[auto_1fr_auto] bg-background bg-grid bg-starfield bg-vignette overflow-hidden">
      {/* Topographic overlay */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-topo-overlay opacity-[0.015]" />

      {/* Ambient glows — layered for depth */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[600px] sm:w-[1100px] h-[500px] sm:h-[900px] rounded-full bg-gold/[0.025] blur-[220px]" />
        <div className="absolute bottom-[-10%] right-[-8%] w-[300px] sm:w-[600px] h-[300px] sm:h-[600px] rounded-full bg-accent-blue/[0.02] blur-[200px]" />
        <div className="absolute top-[50%] left-[-12%] w-[250px] sm:w-[450px] h-[250px] sm:h-[450px] rounded-full bg-accent-purple/[0.012] blur-[180px]" />
        {/* Hero focal glow */}
        <div className="absolute top-[15%] left-1/2 -translate-x-1/2 w-[280px] sm:w-[500px] h-[150px] sm:h-[300px] rounded-full bg-gold/[0.015] blur-[120px]" />
      </div>

      {/* Faint scanline overlay */}
      <div className="pointer-events-none fixed inset-0 z-0 bg-scanlines" />

      {/* ─── Header ─── */}
      <header className="relative z-10 page-grid py-4 sm:py-5">
        <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ChronosLogo size={36} />
          <div className="flex flex-col">
            <span className="font-display text-lg font-bold tracking-[0.25em] text-gradient-gold leading-none">
              CHRONOS
            </span>
            <span className="text-[8px] font-mono tracking-[0.3em] text-muted/30 uppercase mt-0.5">
              History Engine
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full border border-navy-lighter/30 bg-surface/20">
            <span className="status-dot status-dot-active" />
            <span className="text-[9px] font-mono tracking-[0.2em] text-muted/40 uppercase">
              Online
            </span>
          </div>
          <Link href="/simulate" className="btn-secondary text-xs">
            <Zap className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Launch</span>
          </Link>
        </div>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <main className="relative z-10 page-grid flex flex-col items-center justify-center text-center">
        <motion.div
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center gap-5 max-w-4xl"
        >
          {/* Prototype badge */}
          <motion.div
            variants={fadeUp}
            custom={0}
            className="flex items-center gap-3 px-5 py-2 rounded-full border border-gold/12 bg-gold/[0.03] backdrop-blur-sm"
          >
            <Sparkles className="w-3 h-3 text-gold/70 animate-pulse" />
            <span className="text-[9px] uppercase tracking-[0.35em] text-gold/50 font-semibold font-display">
              Built for the Gemini AI Challenge
            </span>
          </motion.div>

          {/* Title block */}
          <motion.div variants={fadeUp} custom={1} className="space-y-3 mt-2">
            <h1 className="font-display text-[3rem] sm:text-[5rem] md:text-[7rem] lg:text-[9rem] font-bold tracking-tighter text-gradient-gold leading-[0.82] hero-title-glow">
              CHRONOS
            </h1>
            <div className="flex items-center justify-center gap-4">
              <div className="w-16 h-px bg-gradient-to-r from-transparent via-gold/25 to-transparent" />
              <span className="text-[10px] sm:text-[11px] font-display font-semibold tracking-[0.5em] text-gold/35 uppercase">
                Alternate History Simulator
              </span>
              <div className="w-16 h-px bg-gradient-to-r from-transparent via-gold/25 to-transparent" />
            </div>
          </motion.div>

          {/* Description */}
          <motion.p
            variants={fadeUp}
            custom={2}
            className="text-base sm:text-lg text-muted/80 max-w-lg leading-relaxed"
          >
            Ask <span className="text-foreground/90 font-medium">&ldquo;what if?&rdquo;</span> and
            watch civilization unfold differently. AI-powered timelines,
            cinematic scene generation, interactive world maps, and
            documentary-style narration.
          </motion.p>

          {/* CTA buttons */}
          <motion.div
            variants={fadeUp}
            custom={3}
            className="flex flex-col sm:flex-row items-center gap-3 mt-3"
          >
            <button
              onClick={() => {
                const el = document.getElementById("prompt-input");
                if (el) {
                  el.focus();
                  el.scrollIntoView({ behavior: "smooth", block: "center" });
                }
              }}
              className="btn-primary px-8 py-3.5 rounded-xl text-sm"
            >
              <Play className="w-4 h-4" />
              Start Simulation
            </button>
            <Link href="/simulate" className="btn-secondary px-6 py-3 rounded-xl text-sm">
              <Compass className="w-4 h-4" />
              Explore Timelines
            </Link>
          </motion.div>
        </motion.div>

        {/* ─── Prompt Input Section ─── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] as const }}
          className="mt-16 w-full max-w-2xl"
        >
          <form onSubmit={handleSubmit}>
            <div className="relative flex gap-2 p-1.5 rounded-2xl border border-navy-lighter/40 bg-surface/30 backdrop-blur-md shadow-lg shadow-black/25 hover:border-gold/15 transition-colors duration-500">
              <input
                id="prompt-input"
                type="text"
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                placeholder="What if the Roman Empire never fell…?"
                className="flex-1 bg-transparent border-0 px-5 py-4 text-foreground placeholder-muted/40 focus:outline-none text-base"
              />
              <button
                type="submit"
                disabled={!inputPrompt.trim()}
                className="btn-primary px-6 py-3 rounded-xl text-sm shrink-0"
              >
                <Zap className="w-4 h-4" />
                Simulate
              </button>
            </div>
          </form>
        </motion.div>

        {/* ─── Featured Scenarios ─── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.7 }}
          className="mt-14 w-full max-w-3xl"
        >
          <p className="section-label justify-center mb-5">
            <span className="text-gold/30">&#x27D0;</span> Featured Scenarios
          </p>

          <div className="relative h-[130px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCarousel}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.4 }}
                className="absolute inset-0"
              >
                <Link
                  href={`/simulate?q=${encodeURIComponent(featuredPrompts[activeCarousel].prompt)}`}
                  className="block h-full card-highlight p-6 hover:border-gold/25 transition-all group corner-accents"
                >
                  <div className="flex items-start gap-5 h-full">
                    <div className="text-3xl mt-1 opacity-70 group-hover:opacity-100 transition-opacity">
                      {featuredPrompts[activeCarousel].icon}
                    </div>
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-[9px] font-mono px-2.5 py-0.5 rounded-full bg-gold/[0.06] text-gold/60 border border-gold/10 tracking-widest uppercase">
                          {featuredPrompts[activeCarousel].era}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-foreground/85 group-hover:text-gold transition-colors mb-1.5 leading-snug">
                        {featuredPrompts[activeCarousel].prompt}
                      </h3>
                      <p className="text-sm text-muted/60">
                        {featuredPrompts[activeCarousel].tagline}
                      </p>
                    </div>
                    <div className="flex items-center text-gold/25 group-hover:text-gold/60 group-hover:translate-x-1 transition-all mt-4">
                      <ChevronRight className="w-5 h-5" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Carousel indicators */}
          <div className="flex justify-center gap-2 mt-5">
            {featuredPrompts.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveCarousel(i)}
                className={`rounded-full transition-all duration-400 ${
                  i === activeCarousel
                    ? "w-8 h-1.5 bg-gold/70"
                    : "w-1.5 h-1.5 bg-navy-lighter/60 hover:bg-muted/30"
                }`}
              />
            ))}
          </div>
        </motion.div>

        {/* ─── Quick Start Prompts ─── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.05, duration: 0.8 }}
          className="mt-14 w-full max-w-3xl"
        >
          <p className="section-label justify-center mb-4">
            <span className="text-gold/30">&#x27D0;</span> Quick Start
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {examplePrompts.map((prompt, i) => (
              <Link
                key={i}
                href={`/simulate?q=${encodeURIComponent(prompt)}`}
                className="text-xs px-3.5 py-2 rounded-full border border-navy-lighter/30 text-muted/60 hover:text-gold hover:border-gold/20 hover:bg-gold/[0.03] transition-all bg-surface/15 backdrop-blur-sm"
              >
                {prompt}
              </Link>
            ))}
          </div>
        </motion.div>

        {/* ─── Divider ─── */}
        <div className="w-full max-w-4xl mt-20 mb-16">
          <div className="divider-diamond">
            <span className="text-gold/15 text-[10px]">&#x25C7;</span>
          </div>
        </div>

        {/* ─── Feature Highlights ─── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.8 }}
          className="w-full max-w-5xl mb-20"
        >
          <div className="text-center mb-10">
            <p className="section-label justify-center mb-3">
              <span className="text-gold/30">&#x27D0;</span> Platform Capabilities
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground/90 tracking-tight">
              A complete alternate-history engine
            </h2>
            <p className="text-sm text-muted/50 mt-2 max-w-md mx-auto">
              Powered by Google Gemini AI to generate, visualize, and narrate
              entire alternate civilizations.
            </p>
          </div>

          <div className="feature-grid">
            {featureHighlights.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <div
                  key={i}
                  className="group p-5 rounded-xl border border-navy-lighter/25 bg-surface/20 backdrop-blur-sm hover:border-gold/15 hover:bg-surface/40 transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-gold/[0.05] border border-gold/10 flex items-center justify-center shrink-0 group-hover:bg-gold/[0.1] group-hover:border-gold/20 transition-all">
                      <Icon className="w-4.5 h-4.5 text-gold/50 group-hover:text-gold/80 transition-colors" />
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-semibold text-foreground/85 mb-1">
                        {feat.label}
                      </h4>
                      <p className="text-xs text-muted/50 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </main>

      {/* ─── Footer ─── */}
      <footer className="relative z-10 text-center py-8 border-t border-navy-lighter/15">
        <p className="text-[11px] text-muted/25 tracking-wide">
          <span className="text-gradient-gold font-display font-semibold">CHRONOS</span>
          {" "}&middot; Built for the Gemini AI Challenge &middot;
          Powered by Google Gemini
        </p>
      </footer>
    </div>
  );
}
