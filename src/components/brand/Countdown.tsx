import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { CURRENT_YEAR, DAY_ONE_START, EVENT_DAYS, EVENT_END, EVENT_START, NEXT_EDITION, eventIsOver } from "@/config/editions";
import { SITE } from "@/config/site";
import { cn } from "@/lib/utils";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** "3 days", then "5 hours" on the last day, then "20 minutes" in the last hour. */
function timeLeft({ days, hours, minutes }: ReturnType<typeof parts>) {
  const [n, unit] = days ? [days, "day"] : hours ? [hours, "hour"] : [Math.max(1, minutes), "minute"];
  return `${n} ${unit}${n === 1 ? "" : "s"}`;
}

export function useCountdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const phase = now < EVENT_START.getTime() ? "before" : now <= EVENT_END.getTime() ? "live" : "after";
  const day = Math.floor((now - DAY_ONE_START.getTime()) / 86400_000) + 1;
  const left = parts(EVENT_START.getTime() - now);
  return { phase, ...left, timeLeft: timeLeft(left), dayOfEvent: Math.min(EVENT_DAYS, Math.max(1, day)) } as const;
}

/** True once the retreat has closed. Re-renders only at that moment, unlike useCountdown. */
export function useEventOver() {
  const [over, setOver] = useState(() => eventIsOver());
  useEffect(() => {
    const t = setInterval(() => setOver(eventIsOver()), 1000);
    return () => clearInterval(t);
  }, []);
  return over;
}

export function Countdown({ className, size = "lg" }: { className?: string; size?: "sm" | "lg" }) {
  const c = useCountdown();
  if (c.phase === "live")
    return (
      <div className={cn("flex flex-col items-center gap-4 text-center lg:items-end lg:text-right", className)}>
        <div className="inline-flex items-center gap-3 rounded-full border border-ember/40 bg-ember/10 px-5 py-2.5">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ember" />
          </span>
          <span className="font-semibold">
            Live now — Day {c.dayOfEvent} of {EVENT_DAYS}
          </span>
        </div>
        {size === "lg" && (
          <div className="glass max-w-sm rounded-2xl px-5 py-4">
            <p className="font-display text-xl font-bold">Need to talk to someone?</p>
            <p className="mt-1 text-sm text-fg/70">Come to the counselling stand at the {SITE.venue} during counselling hours. A counsellor will be glad to sit with you.</p>
            <Link to="/counselling" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
              Or book a session here <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
    );
  if (c.phase === "after")
    return size === "lg" ? (
      <div className={cn("glass w-full max-w-sm overflow-hidden rounded-2xl text-center", className)}>
        <div className="px-6 pb-4 pt-5">
          <p className="eyebrow text-ember-text">YMR {CURRENT_YEAR} is a wrap</p>
          <p className="mt-2 font-display text-3xl font-black leading-tight">
            See you at <span className="text-metal">YMR {NEXT_EDITION.year}</span>
          </p>
        </div>
        <img
          src={NEXT_EDITION.flyer}
          alt={`YMR ${NEXT_EDITION.year}: ${NEXT_EDITION.theme}, ${NEXT_EDITION.dates}`}
          width={864}
          height={1080}
          loading="lazy"
          className="h-auto w-full"
        />
        <div className="px-6 py-4">
          <Link to="/counselling" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
            Still need to talk? Request counselling <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    ) : null;
  const units = [
    ["Days", c.days],
    ["Hours", c.hours],
    ["Minutes", c.minutes],
    ["Seconds", c.seconds],
  ] as const;
  return (
    <div className={cn("flex items-stretch gap-2 sm:gap-3", className)} role="timer" aria-label={`${c.days} days ${c.hours} hours until YMR 2026`}>
      {units.map(([label, v], i) => (
        <div key={label} className="flex items-center gap-2 sm:gap-3">
          <div
            className={cn(
              "glass flex flex-col items-center rounded-2xl",
              size === "lg" ? "min-w-[64px] px-3 py-3 sm:min-w-[88px] sm:px-4 sm:py-4" : "min-w-[52px] px-2 py-2",
            )}
          >
            <span className={cn("tabular font-display font-bold leading-none text-metal", size === "lg" ? "text-3xl sm:text-5xl" : "text-xl")}>
              {String(v).padStart(2, "0")}
            </span>
            <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-fg/60 sm:text-[10px]">{label}</span>
          </div>
          {i < units.length - 1 && <span className="hidden font-display text-2xl text-brand/50 sm:block">:</span>}
        </div>
      ))}
    </div>
  );
}
