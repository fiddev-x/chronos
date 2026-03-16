"use client";

import { useState, useMemo, useCallback } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from "react-simple-maps";
import { motion, AnimatePresence } from "framer-motion";
import { Globe, MapPin, AlertTriangle, Shield, TrendingUp } from "lucide-react";
import type { Region } from "@/types/simulation";
import { getCountryCodesForRegion, getRegionColor } from "@/lib/regionGeo";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

interface WorldMapProps {
  regions: Region[];
}

interface Tooltip {
  x: number;
  y: number;
  name: string;
  change: string;
  color: string;
  importance: string;
}

/* ── Importance icon helper ── */
function ImportanceIcon({ importance }: { importance: string }) {
  if (importance === "high")
    return <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />;
  if (importance === "medium")
    return <TrendingUp className="w-3.5 h-3.5 text-amber-400" />;
  return <Shield className="w-3.5 h-3.5 text-blue-400" />;
}

/* ── Region center coordinates for zoom focus ── */
const regionCenters: Record<string, [number, number]> = {
  europe: [15, 50],
  africa: [20, 5],
  asia: [90, 35],
  "east asia": [115, 35],
  "south asia": [78, 22],
  "southeast asia": [110, 5],
  "central asia": [65, 42],
  "north america": [-100, 45],
  "south america": [-60, -15],
  americas: [-80, 15],
  "middle east": [45, 28],
  oceania: [140, -25],
  mediterranean: [18, 38],
  scandinavia: [15, 62],
};

function getRegionCenter(name: string): [number, number] {
  const lower = name.toLowerCase().trim();
  if (regionCenters[lower]) return regionCenters[lower];
  for (const [key, coords] of Object.entries(regionCenters)) {
    if (lower.includes(key) || key.includes(lower)) return coords;
  }
  return [0, 20];
}

export default function WorldMap({ regions }: WorldMapProps) {
  const [tooltip, setTooltip] = useState<Tooltip | null>(null);
  const [activeRegion, setActiveRegion] = useState<string | null>(null);

  // Build a mapping: ISO code → { region index, region data }
  const codeToRegion = useMemo(() => {
    const map = new Map<string, { index: number; region: Region }>();
    regions.forEach((region, i) => {
      const codes = getCountryCodesForRegion(region.name);
      codes.forEach((code) => {
        map.set(code, { index: i, region });
      });
    });
    return map;
  }, [regions]);

  // Active region data for detail panel
  const activeRegionData = useMemo(() => {
    if (!activeRegion) return null;
    const idx = regions.findIndex((r) => r.name === activeRegion);
    if (idx < 0) return null;
    return { region: regions[idx], index: idx };
  }, [activeRegion, regions]);

  // Zoom config — focus on selected region or show globe
  const zoomConfig = useMemo(() => {
    if (!activeRegion) return { center: [0, 20] as [number, number], zoom: 1 };
    const center = getRegionCenter(activeRegion);
    return { center, zoom: 2.2 };
  }, [activeRegion]);

  const handleMouseMove = useCallback(
    (evt: React.MouseEvent, match: { index: number; region: Region }) => {
      setTooltip({
        x: evt.clientX,
        y: evt.clientY,
        name: match.region.name,
        change: match.region.change,
        color: getRegionColor(match.index),
        importance: match.region.importance || "medium",
      });
    },
    []
  );

  const toggleRegion = useCallback((name: string) => {
    setActiveRegion((prev) => (prev === name ? null : name));
    setTooltip(null);
  }, []);

  return (
    <section className="mb-14">
      <div className="relative card-surface overflow-hidden">
        {/* ── Map header ── */}
        <div className="px-6 py-4 border-b border-navy-lighter/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gold/10 flex items-center justify-center border border-gold/20">
              <Globe className="w-4 h-4 text-gold" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground tracking-tight">
                Geopolitical Impact Map
              </h3>
              <p className="text-[10px] text-muted/50 font-mono tracking-wider">
                {regions.length} REGIONS AFFECTED ·{" "}
                {regions.filter((r) => r.importance === "high").length} CRITICAL
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-[9px] text-muted/40 font-mono tracking-wider">
            <span>CLICK REGION TO FOCUS</span>
            <span className="text-navy-lighter">|</span>
            <span>SCROLL TO ZOOM</span>
          </div>
        </div>

        {/* ── Region selector bar ── */}
        <div className="px-4 py-3 border-b border-navy-lighter/20 bg-navy/30 flex gap-2 overflow-x-auto scrollbar-hide">
          {regions.map((r, i) => {
            const isActive = activeRegion === r.name;
            return (
              <button
                key={i}
                onClick={() => toggleRegion(r.name)}
                className={`
                  flex-shrink-0 flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all duration-300
                  ${isActive
                    ? "text-foreground shadow-lg shadow-gold/10 border"
                    : "text-muted/60 border border-transparent hover:text-foreground hover:bg-navy-lighter/30"
                  }
                `}
                style={
                  isActive
                    ? {
                        backgroundColor: `${getRegionColor(i)}18`,
                        borderColor: `${getRegionColor(i)}50`,
                        boxShadow: `0 0 20px ${getRegionColor(i)}15`,
                      }
                    : undefined
                }
              >
                <span
                  className="w-2 h-2 rounded-full transition-all duration-300"
                  style={{
                    backgroundColor: getRegionColor(i),
                    boxShadow: isActive
                      ? `0 0 8px ${getRegionColor(i)}80`
                      : "none",
                  }}
                />
                <span>{r.name}</span>
                {r.importance === "high" && (
                  <span className="w-1 h-1 rounded-full bg-rose-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* ── Map container ── */}
        <div className="relative bg-[#060a14]">
          {/* Subtle radial glow behind selected region */}
          <AnimatePresence>
            {activeRegionData && (
              <motion.div
                key={activeRegion}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6 }}
                className="absolute inset-0 pointer-events-none z-10"
                style={{
                  background: `radial-gradient(ellipse at 50% 50%, ${getRegionColor(activeRegionData.index)}12 0%, transparent 60%)`,
                }}
              />
            )}
          </AnimatePresence>

          {/* SVG filter definitions for glow effects */}
          <svg width="0" height="0" className="absolute">
            <defs>
              <filter id="region-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <filter id="region-glow-strong" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
          </svg>

          <ComposableMap
            projection="geoNaturalEarth1"
            projectionConfig={{ scale: 155, center: [0, 0] }}
            width={960}
            height={500}
            className="w-full h-auto relative z-[1]"
          >
            <ZoomableGroup
              center={zoomConfig.center}
              zoom={zoomConfig.zoom}
              minZoom={1}
              maxZoom={6}
              translateExtent={[[-200, -200], [1160, 700]]}
            >
              {/* Graticule-like grid lines */}
              <line x1="0" y1="250" x2="960" y2="250" stroke="#1a2a4a" strokeWidth="0.3" strokeDasharray="4 4" opacity="0.5" />
              <line x1="480" y1="0" x2="480" y2="500" stroke="#1a2a4a" strokeWidth="0.3" strokeDasharray="4 4" opacity="0.5" />

              <Geographies geography={GEO_URL}>
                {({ geographies }) =>
                  geographies.map((geo) => {
                    const isoCode = geo.properties?.ISO_A3 || geo.id;
                    const match = codeToRegion.get(isoCode);
                    const isSelected =
                      !!activeRegion && match?.region.name === activeRegion;
                    const isHighlighted = !!match;
                    const isDimmed =
                      !!activeRegion && !isSelected;

                    // Compute fills
                    const color = match
                      ? getRegionColor(match.index)
                      : "#1a2a4a";
                    const defaultFill = isSelected
                      ? color
                      : isDimmed && isHighlighted
                      ? `${color}35`
                      : isDimmed
                      ? "#0f1a2e"
                      : isHighlighted
                      ? `${color}B0`
                      : "#152040";

                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        onMouseEnter={(evt) => {
                          if (match) handleMouseMove(evt, match);
                        }}
                        onMouseMove={(evt) => {
                          if (match) handleMouseMove(evt, match);
                        }}
                        onMouseLeave={() => setTooltip(null)}
                        onClick={() => {
                          if (match) toggleRegion(match.region.name);
                        }}
                        style={{
                          default: {
                            fill: defaultFill,
                            stroke: isSelected
                              ? `${color}90`
                              : isHighlighted
                              ? "#0c1425"
                              : "#0a1020",
                            strokeWidth: isSelected ? 1.8 : 0.4,
                            outline: "none",
                            transition: "all 0.5s cubic-bezier(0.4, 0, 0.2, 1)",
                            filter: isSelected ? "url(#region-glow)" : "none",
                          },
                          hover: {
                            fill: isHighlighted ? color : "#1e3050",
                            stroke: isHighlighted ? `${color}` : "#1a2a4a",
                            strokeWidth: isHighlighted ? 1.5 : 0.4,
                            outline: "none",
                            cursor: isHighlighted ? "pointer" : "default",
                            filter: isHighlighted
                              ? "url(#region-glow) brightness(1.25)"
                              : "none",
                            transition: "all 0.2s ease",
                          },
                          pressed: {
                            fill: isHighlighted ? color : "#152040",
                            outline: "none",
                          },
                        }}
                      />
                    );
                  })
                }
              </Geographies>
            </ZoomableGroup>
          </ComposableMap>

          {/* Corner decorative frame elements */}
          <div className="absolute top-3 left-3 w-6 h-6 border-t border-l border-gold/15 rounded-tl pointer-events-none" />
          <div className="absolute top-3 right-3 w-6 h-6 border-t border-r border-gold/15 rounded-tr pointer-events-none" />
          <div className="absolute bottom-3 left-3 w-6 h-6 border-b border-l border-gold/15 rounded-bl pointer-events-none" />
          <div className="absolute bottom-3 right-3 w-6 h-6 border-b border-r border-gold/15 rounded-br pointer-events-none" />
        </div>

        {/* ── Selected region detail panel ── */}
        <AnimatePresence mode="wait">
          {activeRegionData && (
            <motion.div
              key={activeRegion}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
              className="overflow-hidden border-t border-navy-lighter/40"
            >
              <div className="relative">
                {/* Top accent line matching region color */}
                <div
                  className="absolute top-0 left-0 right-0 h-[2px]"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${getRegionColor(activeRegionData.index)}, transparent)`,
                  }}
                />

                <div className="p-6">
                  {/* Region header */}
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center border"
                        style={{
                          backgroundColor: `${getRegionColor(activeRegionData.index)}15`,
                          borderColor: `${getRegionColor(activeRegionData.index)}30`,
                          boxShadow: `0 0 20px ${getRegionColor(activeRegionData.index)}10`,
                        }}
                      >
                        <MapPin
                          className="w-5 h-5"
                          style={{ color: getRegionColor(activeRegionData.index) }}
                        />
                      </div>
                      <div>
                        <h4 className="text-base font-display font-bold text-foreground tracking-tight">
                          {activeRegionData.region.name}
                        </h4>
                        <div className="flex items-center gap-2 mt-0.5">
                          <ImportanceIcon
                            importance={activeRegionData.region.importance || "medium"}
                          />
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                              activeRegionData.region.importance === "high"
                                ? "badge-high"
                                : activeRegionData.region.importance === "low"
                                ? "badge-low"
                                : "badge-medium"
                            }`}
                          >
                            {activeRegionData.region.importance || "medium"}{" "}
                            impact
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => setActiveRegion(null)}
                      className="text-xs text-muted/40 hover:text-muted transition-colors px-2 py-1 rounded hover:bg-navy-lighter/30"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Region change description */}
                  <div
                    className="rounded-xl p-4 border mb-3"
                    style={{
                      backgroundColor: `${getRegionColor(activeRegionData.index)}06`,
                      borderColor: `${getRegionColor(activeRegionData.index)}15`,
                    }}
                  >
                    <p className="text-sm text-foreground/80 leading-relaxed">
                      {activeRegionData.region.change}
                    </p>
                  </div>

                  {/* Voice line quote */}
                  {activeRegionData.region.voiceLine && (
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2, duration: 0.4 }}
                      className="flex items-start gap-2.5 pl-1"
                    >
                      <div
                        className="w-0.5 h-full min-h-[24px] rounded-full shrink-0"
                        style={{ backgroundColor: `${getRegionColor(activeRegionData.index)}60` }}
                      />
                      <p className="text-xs text-gold/70 italic leading-relaxed">
                        &ldquo;{activeRegionData.region.voiceLine}&rdquo;
                      </p>
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Hover tooltip ── */}
        <AnimatePresence>
          {tooltip && !activeRegion && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.12 }}
              className="fixed z-[9999] max-w-[280px] pointer-events-none"
              style={{ left: tooltip.x + 16, top: tooltip.y - 16 }}
            >
              <div
                className="backdrop-blur-xl rounded-xl p-3.5 shadow-2xl border"
                style={{
                  backgroundColor: "rgba(6, 10, 20, 0.92)",
                  borderColor: `${tooltip.color}30`,
                  boxShadow: `0 8px 32px rgba(0,0,0,0.5), 0 0 20px ${tooltip.color}08`,
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{
                      backgroundColor: tooltip.color,
                      boxShadow: `0 0 6px ${tooltip.color}60`,
                    }}
                  />
                  <span className="text-sm font-display font-semibold text-foreground">
                    {tooltip.name}
                  </span>
                  <span
                    className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded border ml-auto ${
                      tooltip.importance === "high"
                        ? "badge-high"
                        : tooltip.importance === "low"
                        ? "badge-low"
                        : "badge-medium"
                    }`}
                  >
                    {tooltip.importance}
                  </span>
                </div>
                <p className="text-[11px] text-foreground/70 leading-relaxed">
                  {tooltip.change.length > 150
                    ? tooltip.change.slice(0, 150) + "…"
                    : tooltip.change}
                </p>
                <p className="text-[9px] text-muted/40 mt-2 font-mono tracking-wider">
                  CLICK TO EXPLORE
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
