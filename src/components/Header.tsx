"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Menu, X, Home, Zap } from "lucide-react";
import ChronosLogo from "./ChronosLogo";

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { href: "/", label: "Home", icon: Home },
    { href: "/simulate", label: "Simulate", icon: Zap },
  ];

  return (
    <header className="sticky top-0 z-50 backdrop-blur-2xl bg-background/70 border-b border-navy-lighter/30">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
        >
          <ChronosLogo size={32} compact />
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-[0.2em] text-gradient-gold leading-none">
              CHRONOS
            </span>
            <span className="text-[7px] font-mono tracking-[0.25em] text-muted/30 uppercase mt-0.5">
              Simulator
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-navy-lighter/30 bg-surface/20">
            <span className="status-dot status-dot-active" />
            <span className="text-[8px] font-mono tracking-[0.15em] text-muted/40 uppercase">
              Online
            </span>
          </div>

          <Link href="/simulate" className="btn-secondary text-xs">
            <Plus className="w-3.5 h-3.5" />
            New
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="md:hidden p-2 rounded-lg text-muted/60 hover:text-foreground hover:bg-surface/40 transition-all"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="md:hidden overflow-hidden border-t border-navy-lighter/20"
          >
            <nav className="px-4 py-3 space-y-1">
              {navLinks.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-foreground/70 hover:text-foreground hover:bg-surface/40 transition-all"
                >
                  <Icon className="w-4 h-4 text-gold/50" />
                  {label}
                </Link>
              ))}

            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
