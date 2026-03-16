"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { MapPin } from "lucide-react";
import type { Region } from "@/types/simulation";

interface RegionsSectionProps {
  regions: Region[];
}

const regionIcons: Record<string, string> = {
  Europe: "🏰",
  Asia: "🏯",
  "East Asia": "🏯",
  "South Asia": "🕉️",
  "Southeast Asia": "🛕",
  "Central Asia": "🐎",
  Africa: "🌍",
  Americas: "🗽",
  "North America": "🗽",
  "South America": "🌎",
  "Middle East": "🕌",
  Oceania: "🌏",
  Mediterranean: "⚓",
  Scandinavia: "🛡️",
  default: "🌐",
};

function getRegionIcon(name: string): string {
  for (const [key, icon] of Object.entries(regionIcons)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return icon;
  }
  return regionIcons.default;
}

function ImportanceBadge({ importance }: { importance: string }) {
  const badgeClass =
    importance === "high"
      ? "badge-high"
      : importance === "low"
        ? "badge-low"
        : "badge-medium";

  return (
    <span
      className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${badgeClass}`}
    >
      {importance}
    </span>
  );
}

export default function RegionsSection({ regions }: RegionsSectionProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });

  // Sort: high importance first
  const sorted = [...regions].sort((a, b) => {
    const order = { high: 0, medium: 1, low: 2 };
    return (
      (order[(a.importance || "medium") as keyof typeof order] ?? 1) -
      (order[(b.importance || "medium") as keyof typeof order] ?? 1)
    );
  });

  return (
    <section id="regions" className="mb-14" ref={ref}>
      <div className="section-divider" />
      <p className="section-label">
        <MapPin className="w-3.5 h-3.5" /> Regional Transformations
      </p>
      <h2 className="font-display text-2xl font-bold text-foreground mb-2 tracking-tight">
        How the World Changed
      </h2>
      <p className="text-sm text-muted/60 mb-10">
        Regional impacts and geopolitical shifts across the alternate globe.
      </p>

      <div className="region-grid">
        {sorted.map((region, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: i * 0.07, duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
            className={`card-surface p-5 card-hover ${
              region.importance === "high" ? "border-gold/20" : ""
            }`}
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">
                  {getRegionIcon(region.name)}
                </span>
                <h3 className="text-base font-semibold text-gold tracking-tight">
                  {region.name}
                </h3>
              </div>
              <ImportanceBadge importance={region.importance || "medium"} />
            </div>
            <p className="text-sm text-foreground/70 leading-relaxed">
              {region.change}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
