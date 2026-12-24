import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Loader2, MessageSquareText, RotateCcw, ShieldCheck, Sparkles, X } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/data/api";
import { cn } from "@/lib/utils";

type Turn = { role: "user" | "assistant"; content: string; error?: boolean };

const SUGGESTIONS = [
  "How many converts have we captured so far this year?",
  "Which counselling requests are urgent and still unassigned?",
  "How many converts haven't been contacted yet, by state?",
  "Who on the team has the most counsellees, and how many reports are written?",
  "How does this year compare with last year?",
];

/** "Ask the data": a chat box for super admins that answers questions from the database. */
export function DataAssistant() {
  const { can } = useAuth();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [turns, busy]);
  useEffect(() => {
    if (open) setTimeout(() => box.current?.focus(), 50);
  }, [open]);

  if (!can("assistant:use")) return null;

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    const next = [...turns, { role: "user" as const, content: question }];
    setTurns(next);
    setText("");
    setBusy(true);
    try {
      // Earlier answers give context for follow-ups; failed ones are left out
      const history = next.filter((t) => !t.error).slice(-12).map(({ role, content }) => ({ role, content }));
      const r = await api.assistant.ask(history);
      setTurns((t) => [...t, { role: "assistant", content: r.reply }]);
    } catch (e) {
      setTurns((t) => [...t, { role: "assistant", content: e instanceof ApiError ? e.message : "Something went wrong. Try again.", error: true }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-gradient-to-br from-gold to-ember px-4 py-3 text-sm font-semibold text-ink shadow-lg shadow-ember/30 transition hover:brightness-105"
            aria-label="Ask the data"
          >
            <Sparkles className="h-4 w-4" /> Ask the data
          </motion.button>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Ask the data"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-3 bottom-3 z-50 flex max-h-[min(640px,calc(100vh-1.5rem))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[420px]"
            onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
          >
            <header className="flex items-center gap-3 border-b bg-gradient-to-r from-ember/10 to-transparent px-4 py-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ember/15 text-ember">
                <MessageSquareText className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Ask the data</p>
                <p className="text-[11px] text-muted-foreground">Answers come straight from the portal's records</p>
              </div>
              {turns.length > 0 && (
                <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setTurns([])} aria-label="Start over" title="Start over">
                  <RotateCcw className="h-4 w-4" />
                </Button>
              )}
              <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-4 w-4" />
              </Button>
            </header>

            <div className="min-h-[220px] flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
              {turns.length === 0 && (
                <div>
                  <p className="text-sm text-muted-foreground">Ask about converts, counselling requests, follow-up or the team. For example:</p>
                  <div className="mt-3 flex flex-col gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button key={s} onClick={() => ask(s)} className="rounded-xl border px-3 py-2 text-left text-[13px] transition hover:border-ember/50 hover:bg-ember/5">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {turns.map((t, i) => (
                <div key={i} className={cn("flex", t.role === "user" ? "justify-end" : "justify-start")}>
                  <p
                    className={cn(
                      "max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed",
                      t.role === "user" ? "rounded-br-md bg-ember text-ink" : t.error ? "rounded-bl-md border border-status-critical/40 bg-status-critical/10" : "rounded-bl-md bg-muted",
                    )}
                  >
                    {t.content}
                  </p>
                </div>
              ))}
              {busy && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Looking it up…
                </div>
              )}
              <div ref={end} />
            </div>

            <form
              className="border-t p-3"
              onSubmit={(e) => {
                e.preventDefault();
                void ask(text);
              }}
            >
              <div className="flex items-end gap-2 rounded-xl border bg-background p-1.5 focus-within:border-ember/60">
                <textarea
                  ref={box}
                  rows={1}
                  value={text}
                  maxLength={4000}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void ask(text);
                    }
                  }}
                  placeholder="Ask a question…"
                  className="max-h-32 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none"
                />
                <Button type="submit" size="icon" className="h-9 w-9 shrink-0" disabled={busy || !text.trim()} aria-label="Ask">
                  <ArrowUp className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-3 w-3 shrink-0" /> Read-only. Phone numbers, emails, addresses and what people wrote are never sent to the AI.
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
