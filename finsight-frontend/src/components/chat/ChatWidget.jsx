import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Loader2,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  WalletCards,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAuth } from "../../hooks/useAuth";
import { useChat } from "../../hooks/useChat";
import TripoAgentAvatar from "./TripoAgentAvatar";

/*
 * ChatWidget
 * ----------
 * Floating 3D Finance Agent ("Tripo") + panel rendered inside AppLayout,
 * so it appears on every logged-in FinSight page.
 *
 *   - Hidden until a chat session is active (started on sign in).
 *   - Token lives only in React state (useChat), never in localStorage.
 *   - Loading states, errors and a friendly expiry message are shown inline.
 */

const SUGGESTED_PROMPTS = [
  {
    label: "Savings rate",
    prompt: "How is my savings rate looking?",
    icon: PiggyBank,
    tone: "text-[var(--success)] bg-[var(--success-soft)]",
  },
  {
    label: "Spending review",
    prompt: "Review my recent spending and top categories",
    icon: TrendingUp,
    tone: "text-[var(--info)] bg-[var(--info-soft)]",
  },
  {
    label: "Budget check",
    prompt: "How am I tracking against my budgets?",
    icon: WalletCards,
    tone: "text-[var(--accent)] bg-[var(--accent-soft)]",
  },
  {
    label: "Next month outlook",
    prompt: "What should I watch out for in my finances next month?",
    icon: Sparkles,
    tone: "text-[var(--warning)] bg-[var(--warning-soft)]",
  },
];

export default function ChatWidget() {
  const { user } = useAuth();
  const { isReady, loading, error, messages, sendMessage } = useChat();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [waveTrigger, setWaveTrigger] = useState(0);
  const scrollEndRef = useRef(null);

  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "there";

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen, loading]);

  const handleToggle = () => {
    setIsOpen((open) => {
      if (!open) {
        setWaveTrigger((n) => n + 1);
      }
      return !open;
    });
  };

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      const content = draft.trim();
      if (!content || loading) {
        return;
      }
      setDraft("");
      await sendMessage(content);
    },
    [draft, loading, sendMessage]
  );

  const handleQuickPrompt = useCallback(
    async (prompt) => {
      if (loading) return;
      await sendMessage(prompt);
    },
    [loading, sendMessage]
  );

  if (!isReady && !loading) {
    return null;
  }

  return (
    <>
      {/* Free-floating 3D Tripo Finance Agent trigger */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-1.5 sm:bottom-5 sm:right-6">
        <AnimatePresence>
          {!isOpen && (
            <motion.button
              type="button"
              onClick={handleToggle}
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.94 }}
              transition={{ duration: 0.2 }}
              className="glass-surface group hidden items-center gap-2 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-[11px] font-semibold text-[var(--text-primary)] shadow-[var(--shadow-md)] transition-all hover:border-[var(--accent)]/40 sm:inline-flex"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--success)] opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--success)]" />
              </span>
              <span>Ask Tripo</span>
            </motion.button>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          aria-label={
            isOpen ? "Close Tripo Finance Agent" : "Open Tripo Finance Agent"
          }
          onClick={handleToggle}
          onMouseEnter={() => setWaveTrigger((n) => n + 1)}
          disabled={loading}
          whileHover={loading ? undefined : { scale: 1.06, y: -3 }}
          whileTap={loading ? undefined : { scale: 0.95 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className={`group relative flex h-[92px] w-[92px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
            loading ? "pointer-events-none opacity-80" : ""
          }`}
        >
          {/* Soft ambient glow halo — no hard border box */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full bg-[radial-gradient(circle,var(--accent-soft)_0%,transparent_70%)] blur-md transition-transform duration-300 group-hover:scale-110"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1.5 h-3 w-12 rounded-full bg-black/15 blur-sm dark:bg-black/45"
          />

          <TripoAgentAvatar
            size={92}
            waveTrigger={waveTrigger}
            className="relative z-10 drop-shadow-[0_10px_18px_rgba(13,148,136,0.22)]"
          />

          {isOpen && (
            <span className="absolute right-1 top-1 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]">
              <X size={13} strokeWidth={2.3} />
            </span>
          )}
        </motion.button>
      </div>

      {/* Tripo Finance Agent Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="fixed bottom-28 right-4 z-50 flex h-[560px] max-h-[calc(100vh-8.5rem)] w-[calc(100vw-2rem)] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-lg)] sm:bottom-28 sm:right-6 sm:w-[420px]"
          >
            {/* Elevated Gradient Header */}
            <div className="relative overflow-hidden border-b border-[var(--border-subtle)] bg-[image:var(--gradient-hero)] px-5 py-4 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#2dd4bf]/20 blur-2xl"
              />

              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md">
                    <TripoAgentAvatar
                      size={48}
                      waveTrigger={waveTrigger}
                      interactive={false}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-bold tracking-tight text-white">
                        Tripo AI
                      </h3>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/25">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Online
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-white/75">
                      Your Personal Finance Agent
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Close Tripo Finance Agent"
                  onClick={() => setIsOpen(false)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
                >
                  <X size={16} strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* Subtle context bar */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-raised)]/60 px-5 py-2 text-[11px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <ShieldCheck size={13} className="text-[var(--accent)]" />
                Connected to your FinSight activity
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                Live
              </span>
            </div>

            {/* Conversation Feed */}
            <div className="flex-1 overflow-y-auto bg-[var(--canvas)]/45 px-4 py-4 sm:px-5">
              {error && (
                <div className="mb-4 rounded-2xl border border-[var(--danger)]/20 bg-[var(--danger-soft)] px-4 py-3 text-xs font-medium text-[var(--danger)]">
                  {error}
                </div>
              )}

              {messages.length === 0 && !loading && (
                <div className="flex h-full flex-col justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
                      <TripoAgentAvatar
                        size={32}
                        waveTrigger={0}
                        interactive={false}
                      />
                    </div>
                    <div className="rounded-2xl rounded-tl-sm border border-[var(--border-subtle)] bg-[var(--surface)] p-4 shadow-[var(--shadow-xs)]">
                      <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                        Hey <span className="font-semibold">{firstName}</span>!
                        I&apos;m{" "}
                        <span className="font-semibold text-[var(--accent)]">
                          Tripo
                        </span>
                        , your finance agent. Ask me about your cash flow,
                        budgets, or savings goals.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                      Quick actions
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {SUGGESTED_PROMPTS.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.prompt}
                            type="button"
                            onClick={() => handleQuickPrompt(item.prompt)}
                            className="group flex flex-col items-start gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 text-left shadow-[var(--shadow-xs)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent)]/40 hover:shadow-[var(--shadow-sm)]"
                          >
                            <span
                              className={`flex h-7 w-7 items-center justify-center rounded-lg ${item.tone}`}
                            >
                              <Icon size={14} strokeWidth={2} />
                            </span>
                            <span className="text-xs font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {messages.map((message, index) => {
                const isUser = message.role === "user";
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`mb-3.5 flex items-end gap-2 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isUser && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
                        <TripoAgentAvatar
                          size={28}
                          waveTrigger={0}
                          interactive={false}
                        />
                      </div>
                    )}
                    <div
                      className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        isUser
                          ? "rounded-br-sm bg-[image:var(--gradient-primary)] text-white shadow-[var(--shadow-sm)]"
                          : "rounded-bl-sm border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]"
                      }`}
                    >
                      {message.content}
                    </div>
                  </motion.div>
                );
              })}

              {loading && (
                <div className="flex items-end gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--shadow-xs)]">
                    <TripoAgentAvatar
                      size={28}
                      waveTrigger={0}
                      interactive={false}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-3 shadow-[var(--shadow-xs)]">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:-0.25s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)] [animation-delay:-0.12s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent)]" />
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-[var(--border-subtle)] bg-[var(--surface)] p-3 sm:p-3.5"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-1.5 pl-4 transition-all focus-within:border-[var(--accent)] focus-within:bg-[var(--surface)] focus-within:ring-2 focus-within:ring-[var(--accent)]/15">
                <input
                  type="text"
                  placeholder="Ask Tripo about your finances…"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  disabled={loading}
                  aria-label="Ask Tripo about your finances"
                  className="h-9 flex-1 bg-transparent text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || loading}
                  aria-label="Send message"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[image:var(--gradient-primary)] text-white shadow-[var(--shadow-sm)] transition-all duration-150 hover:scale-105 hover:shadow-[var(--shadow-md)] active:scale-95 disabled:pointer-events-none disabled:opacity-45"
                >
                  {loading ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <ArrowUp size={17} strokeWidth={2.4} />
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
