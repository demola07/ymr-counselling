import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, ChevronDown, Search, X } from "lucide-react";
import { Embers } from "@/components/brand/Embers";
import { BrandLockup } from "@/components/brand/Logo";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/brand/ThemeToggle";

/** Two-panel layout for the public forms: a visual story on the left, the wizard on the right. */
export function FormShell({
  image,
  eyebrow,
  title,
  verse,
  verseRef,
  children,
}: {
  image: string;
  eyebrow: string;
  title: ReactNode;
  verse: string;
  verseRef: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas text-fg lg:grid lg:grid-cols-[minmax(380px,0.9fr)_1.1fr]">
      <aside className="grain relative overflow-hidden lg:sticky lg:top-0 lg:h-screen">
        <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-canvas/70 via-canvas/80 to-canvas lg:bg-gradient-to-r lg:from-canvas/40 lg:via-canvas/70 lg:to-canvas" />
        <Embers density={36} className="absolute inset-0 h-full w-full" />
        <div className="relative flex h-full flex-col justify-between gap-10 p-6 sm:p-10">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2 text-sm text-fg/70 hover:text-fg">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            <span className="flex items-center gap-2">
              <ThemeToggle />
              <BrandLockup />
            </span>
          </div>
          <div className="max-w-md pb-2 lg:pb-10">
            <p className="eyebrow text-ember-text">{eyebrow}</p>
            <h1 className="mt-4 font-display text-4xl font-bold leading-[1.05] sm:text-5xl">{title}</h1>
            <blockquote className="mt-5 border-l-2 border-gold/60 pl-4 lg:mt-8 lg:pl-5">
              <p className="font-display text-base leading-snug text-fg/85 lg:text-xl">“{verse}”</p>
              <footer className="mt-2 text-sm text-brand">{verseRef}</footer>
            </blockquote>
          </div>
        </div>
      </aside>
      <main className="relative px-5 py-10 sm:px-10 lg:px-16 lg:py-16">
        <div className="mx-auto max-w-xl">{children}</div>
      </main>
    </div>
  );
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="mb-10">
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s} className="flex flex-1 flex-col gap-2">
            <div className="h-1 overflow-hidden rounded-full bg-fg/10">
              <motion.div
                className="h-full bg-gradient-to-r from-gold to-ember"
                initial={false}
                animate={{ width: i < current ? "100%" : i === current ? "50%" : "0%" }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <span className={cn("hidden text-[11px] font-semibold uppercase tracking-[0.16em] sm:block", i <= current ? "text-brand" : "text-fg/35")}>{s}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-fg/50 sm:hidden">
        Step {current + 1} of {steps.length} · {steps[current]}
      </p>
    </div>
  );
}

export function StepPanel({ stepKey, children }: { stepKey: string | number; children: ReactNode }) {
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={stepKey}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24 }}
        transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
        className="space-y-6"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function Field({ label, hint, error, children, optional, className }: { label: string; hint?: string; error?: string; children: ReactNode; optional?: boolean; className?: string }) {
  return (
    <label className={cn("block space-y-2", className)}>
      <span className="flex items-baseline justify-between gap-2 text-sm font-medium text-fg/90">
        {label}
        {optional && <span className="text-xs font-normal text-fg/40">Optional</span>}
      </span>
      {children}
      {error ? <span className="block text-xs text-red-600 dark:text-red-400">{error}</span> : hint ? <span className="block text-xs text-fg/45">{hint}</span> : null}
    </label>
  );
}

export const inputCls =
  "h-12 w-full rounded-xl border border-fg/10 bg-fg/[0.04] px-4 text-[15px] text-fg placeholder:text-fg/30 outline-none transition focus:border-gold/70 focus:bg-fg/[0.06] focus:ring-4 focus:ring-gold/10";

export function Chips<T extends string>({
  options,
  value,
  onChange,
  multiple,
}: {
  options: readonly T[];
  value: T[] | T | null;
  onChange: (v: T[] | T) => void;
  multiple?: boolean;
}) {
  const selected = Array.isArray(value) ? value : value ? [value] : [];
  return (
    <div className="flex flex-wrap gap-2" role={multiple ? "group" : "radiogroup"}>
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <button
            type="button"
            key={o}
            role={multiple ? "checkbox" : "radio"}
            aria-checked={on}
            onClick={() => {
              if (multiple) onChange((on ? selected.filter((x) => x !== o) : [...selected, o]) as T[]);
              else onChange(o);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition",
              on ? "border-gold bg-gold/15 text-brand" : "border-fg/10 bg-fg/[0.03] text-fg/75 hover:border-fg/25",
            )}
          >
            {on && <Check className="h-3.5 w-3.5" />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function NavButtons({ step, last, onBack, busy, nextLabel = "Continue", submitLabel = "Submit" }: { step: number; last: boolean; onBack: () => void; busy?: boolean; nextLabel?: string; submitLabel?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 pt-4">
      {step > 0 ? (
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-full px-4 py-3 text-sm text-fg/70 hover:text-fg">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      ) : (
        <span />
      )}
      <button type="submit" disabled={busy} className="btn-ember min-w-[150px] disabled:opacity-60">
        {busy ? "Sending…" : last ? submitLabel : nextLabel}
      </button>
    </div>
  );
}

export function SuccessCard({ title, children, reference }: { title: string; children: ReactNode; reference?: string }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
      <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-ember/30 animate-pulse-ring" />
        <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-gold to-ember text-ink">
          <Check className="h-10 w-10" strokeWidth={3} />
        </span>
      </div>
      <h2 className="mt-8 font-display text-4xl font-bold">{title}</h2>
      {reference && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-gold/10 px-4 py-1.5 text-sm">
          Your reference <span className="font-mono font-bold text-brand">{reference}</span>
        </p>
      )}
      <div className="mx-auto mt-6 max-w-md space-y-4 text-fg/70">{children}</div>
      <Link to="/" className="btn-ghost-gold mt-10">
        Back to home
      </Link>
    </motion.div>
  );
}

/**
 * A text box with a searchable list under it. Pick from the list, or type an
 * answer that isn't on it: whatever is in the box is the value.
 */
export function SearchSelect({
  value,
  onChange,
  options,
  aliases = {},
  placeholder = "Start typing to search",
  pinned = [],
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  aliases?: Record<string, string[]>;
  placeholder?: string;
  /** Shown first when nothing is typed */
  pinned?: readonly string[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null); // null: show the whole list
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);

  const matches = useMemo(() => {
    const q = (query ?? "").trim().toLowerCase();
    if (!q) return [...pinned, ...options.filter((o) => !pinned.includes(o))];
    // Exact name or short name first ("uk" → United Kingdom), then starts-with, then contains
    const rank = (o: string) => {
      const names = [o, ...(aliases[o] ?? [])].map((x) => x.toLowerCase());
      if (names.some((x) => x === q)) return 0;
      if (names.some((x) => x.startsWith(q))) return 1;
      if (names.some((x) => x.split(/[\s(]+/).some((w) => w.startsWith(q)))) return 2;
      return names.some((x) => x.includes(q)) ? 3 : -1;
    };
    return options
      .map((o) => [o, rank(o)] as const)
      .filter(([, r]) => r >= 0)
      .sort((a, b) => a[1] - b[1])
      .map(([o]) => o);
  }, [query, options, aliases, pinned]);
  const typed = (query ?? "").trim();
  const offerTyped = typed && !options.some((o) => o.toLowerCase() === typed.toLowerCase());
  const rows = [...matches.map((m) => ({ label: m, value: m, own: false })), ...(offerTyped ? [{ label: `Use “${typed}”`, value: typed, own: true }] : [])];

  const pick = (v: string) => {
    onChange(v);
    setQuery(null);
    setOpen(false);
  };
  const move = (d: number) => {
    const next = Math.max(0, Math.min(rows.length - 1, active + d));
    setActive(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-fg/35" />
      <input
        className={cn(inputCls, "pl-10 pr-16")}
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && rows[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onFocus={() => {
          setOpen(true);
          setQuery(null);
          setActive(Math.max(0, matches.indexOf(value)));
        }}
        onBlur={() => {
          setOpen(false);
          setQuery(null);
          if (value !== value.trim()) onChange(value.trim());
        }}
        onChange={(e) => {
          onChange(e.target.value);
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) setOpen(true);
            else move(1);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            move(-1);
          } else if (e.key === "Enter" && open) {
            e.preventDefault();
            const row = rows[active];
            if (row) pick(row.value);
            else setOpen(false);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      <span className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-fg/40">
        {value && (
          <button type="button" tabIndex={-1} aria-label="Clear" className="rounded-full p-1 hover:text-fg" onMouseDown={(e) => e.preventDefault()} onClick={() => pick("")}>
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <ChevronDown className="h-4 w-4" />
      </span>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-fg/10 bg-canvas p-1 shadow-xl shadow-black/20"
        >
          {rows.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-fg/45">Type your answer</li>
          ) : (
            rows.map((r, i) => (
              <li
                key={`${r.own ? "own:" : ""}${r.value}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={r.value === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(r.value)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm",
                  i === active ? "bg-gold/15 text-fg" : "text-fg/80",
                  r.own && "border-t border-fg/10 font-medium text-brand",
                )}
              >
                {r.label}
                {r.value === value && !r.own && <Check className="h-3.5 w-3.5 shrink-0 text-brand" />}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
