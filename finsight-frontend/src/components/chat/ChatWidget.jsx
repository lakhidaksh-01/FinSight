import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Send, X } from "lucide-react";
import { useChat } from "../../hooks/useChat";
import Button from "../common/Button";
import Input from "../common/Input";

/*
 * ChatWidget
 * ----------
 * Floating chat button + panel rendered inside AppLayout, so it appears on
 * every logged-in FinSight page.
 *
 *   - Hidden until a chat session is active (started on sign in).
 *   - Token lives only in React state (useChat), never in localStorage.
 *   - Loading states, errors and a friendly expiry message are shown inline.
 */

export default function ChatWidget() {
  const { isReady, loading, error, messages, sendMessage } = useChat();
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const scrollEndRef = useRef(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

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

  if (!isReady && !loading) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        aria-label={isOpen ? "Close chat" : "Open chat"}
        onClick={() => setIsOpen((open) => !open)}
        disabled={loading}
        className={`fixed bottom-6 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--text-inverse)] shadow-[var(--shadow-lg)] transition-all duration-200 hover:bg-[var(--accent-strong)] hover:shadow-[var(--shadow-xl)] ${
          loading ? "opacity-70 pointer-events-none" : ""
        }`}
      >
        {loading ? (
          <Loader2 size={18} className="animate-spin" />
        ) : isOpen ? (
          <X size={20} strokeWidth={2} />
        ) : (
          <MessageCircle size={20} strokeWidth={2} />
        )}
      </button>
      {isOpen && (
        <div
          className="fixed bottom-22 right-6 z-50 w-[430px] max-w-full max-h-[85vh] rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] shadow-[var(--shadow-xl)] flex flex-col transition-all duration-300"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4 rounded-t-3xl bg-[var(--surface)]">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-strong)]">
                <MessageCircle size={18} strokeWidth={1.8} />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  FinSight Assistant
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Ask about your spending, budgets and goals
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setIsOpen(false)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--text-primary)]"
            >
              <X size={18} strokeWidth={1.8} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {error && (
              <div className="mb-4 rounded-lg border border-[var(--danger)]/20 bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--danger)]">
                {error}
              </div>
            )}

            {messages.length === 0 && !loading && (
              <div className="h-full flex flex-col items-center justify-center text-center">
                <p className="text-sm text-[var(--text-muted)]">
                  Send a message to get started.
                </p>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`mb-3 ${
                  message.role === "user" ? "ml-auto" : "mr-auto"
                }`}
              >
                <div
                  className={`inline-block max-w-[80%] rounded-2xl p-3.5 text-sm leading-relaxed ${
                    message.role === "user"
                      ? "bg-[var(--accent)] text-[var(--text-inverse)] rounded-tr-none shadow-[var(--shadow-sm)]"
                      : "bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--text-primary)] rounded-tl-none shadow-[var(--shadow-sm)]"
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex w-fit items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] px-3.5 py-2.5 text-xs text-[var(--text-muted)] mr-auto">
                <Loader2 size={14} className="animate-spin" />
                <span>Thinking…</span>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-[var(--border-subtle)] p-4 sm:p-5 bg-[var(--surface)] rounded-b-3xl">
            <div className="relative flex gap-2">
              <Input
                label=""
                placeholder="Ask about your finances…"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={loading}
                className="border-0 bg-transparent focus:ring-0 p-0"
              />
              <Button
                type="submit"
                loading={loading}
                disabled={!draft.trim() || loading}
                variant="primary"
                size="small"
              >
                <Send size={17} strokeWidth={2} />
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
