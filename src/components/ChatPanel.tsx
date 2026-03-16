"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, ChevronDown, Send } from "lucide-react";
import type { SimulationResult, ChatMessage } from "@/types/simulation";

interface ChatPanelProps {
  simulation: SimulationResult;
}

export default function ChatPanel({ simulation }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    const userMessage: ChatMessage = { role: "user", content: trimmed };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          context: simulation,
          history: [...messages, userMessage],
        }),
      });

      const data = await res.json();
      if (data.success && data.reply) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.reply },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.error || "Sorry, something went wrong.",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Network error. Please try again." },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section id="chat" className="mb-14">
      <div className="section-divider" />

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between mb-4 group"
      >
        <div>
          <p className="section-label mb-0">
            <MessageCircle className="w-3.5 h-3.5" /> Deep Exploration
          </p>
          <h2 className="font-display text-2xl font-bold text-foreground group-hover:text-gold transition-colors text-left tracking-tight">
            Continue the Conversation
          </h2>
        </div>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="text-muted"
        >
          <ChevronDown className="w-4 h-4" />
        </motion.span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="card-surface overflow-hidden">
              {/* Suggested questions */}
              {messages.length === 0 &&
                simulation.followUpQuestions.length > 0 && (
                  <div className="p-5 border-b border-navy-lighter/30">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted/60 mb-3">
                      Suggested follow-up questions
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {simulation.followUpQuestions.map((q, i) => (
                        <button
                          key={i}
                          onClick={() => setInput(q)}
                          className="text-xs px-3.5 py-2 rounded-lg border border-gold/15 text-gold/70 hover:bg-gold/10 hover:text-gold hover:border-gold/30 transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {/* Messages */}
              <div className="h-96 overflow-y-auto p-5 space-y-4">
                {messages.length === 0 && (
                  <div className="text-center py-12">
                    <MessageCircle className="w-8 h-8 text-muted/30 mx-auto mb-3" />
                    <p className="text-muted/60 text-sm">
                      Ask anything about this alternate timeline…
                    </p>
                    <p className="text-muted/40 text-xs mt-1">
                      CHRONOS remembers the entire simulation context
                    </p>
                  </div>
                )}

                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-5 py-3.5 text-sm ${
                        msg.role === "user"
                          ? "bg-gold/10 text-foreground border border-gold/15"
                          : "bg-navy-light/60 text-foreground/85 border border-navy-lighter/30"
                      }`}
                    >
                      {msg.role === "assistant" && (
                        <p className="text-[10px] font-semibold text-gold/50 uppercase tracking-wider mb-1.5">
                          CHRONOS
                        </p>
                      )}
                      <p className="whitespace-pre-line leading-relaxed">
                        {msg.content}
                      </p>
                    </div>
                  </motion.div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-navy-light/60 rounded-2xl px-5 py-3.5 border border-navy-lighter/30">
                      <p className="text-[10px] font-semibold text-gold/50 uppercase tracking-wider mb-1.5">
                        CHRONOS
                      </p>
                      <div className="flex items-center gap-1.5">
                        {[0, 1, 2].map((dot) => (
                          <motion.div
                            key={dot}
                            className="w-1.5 h-1.5 rounded-full bg-gold/50"
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{
                              duration: 1,
                              repeat: Infinity,
                              delay: dot * 0.2,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-navy-lighter/30 flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSend()}
                  placeholder="Ask about this alternate timeline…"
                  className="flex-1 bg-navy/30 border border-navy-lighter/40 rounded-xl px-4 py-3 text-sm text-foreground placeholder-muted/40 focus:outline-none focus:border-gold/30 focus:ring-1 focus:ring-gold/10 transition-all"
                  disabled={isLoading}
                />
                <button
                  onClick={handleSend}
                  disabled={isLoading || !input.trim()}
                  className="btn-primary px-6 py-3 rounded-xl text-sm"
                >
                  <Send className="w-4 h-4" />
                  Send
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
