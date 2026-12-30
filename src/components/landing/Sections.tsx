import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  HandHeart,
  HeartHandshake,
  Lock,
  MapPin,
  MessageCircleHeart,
  Pause,
  Phone,
  Play,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { Reveal } from "@/components/brand/Reveal";
import { Countdown, useCountdown, useEventOver } from "@/components/brand/Countdown";
import { Embers } from "@/components/brand/Embers";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { EDITIONS } from "@/config/editions";
import { MINISTERS, SITE } from "@/config/site";
import { cn } from "@/lib/utils";

/* ---------------- marquee ---------------- */
export function Marquee() {
  const words = ["City Takers", "Ten years of fire", "Dec 26 – 30", "Redemption City", "You are not alone", "Nations, arise"];
  const row = [...words, ...words];
  return (
    <div className="relative overflow-hidden border-y border-fg/5 bg-canvas-2 py-5 mask-fade-x" aria-hidden>
      <div className="flex w-max animate-marquee gap-10 whitespace-nowrap">
        {[...row, ...row].map((w, i) => (
          <span key={i} className={cn("font-display text-3xl font-bold uppercase tracking-wider sm:text-5xl", i % 2 ? "outline-text" : "text-metal")}>
            {w} <span className="mx-6 text-ember-text">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- three doors ---------------- */
const DOORS = [
  {
    to: "/counselling",
    eyebrow: "For anyone",
    title: "Book a counselling session",
    body: "Relationships, purpose, grief, fear, faith — bring it. Meet a counsellor in person at the retreat, on a call, or on WhatsApp.",
    bodyAfter: "Relationships, purpose, grief, fear, faith — bring it. Talk with a counsellor on a call or on WhatsApp.",
    cta: "Book a session",
    icon: HeartHandshake,
    image: "/site/expect-prayer.jpg",
  },
  {
    to: "/new-believer",
    eyebrow: "New believers",
    title: "I gave my life to Jesus",
    body: "Welcome home. Tell us how to reach you and a follow-up counsellor will walk your first steps with you — long after the retreat.",
    cta: "Start my journey",
    icon: Sparkles,
    image: "/site/expect-fire.jpg",
  },
  {
    to: "/join",
    eyebrow: "Serve",
    title: "Join the counselling team",
    body: "Trained, prayerful and patient? Serve on the City Takers counselling & follow-up team this December.",
    bodyAfter: "Trained, prayerful and patient? Help us follow up everyone who met Jesus or asked for help at City Takers.",
    cta: "Apply to serve",
    icon: HandHeart,
    image: "/site/expect-worship.jpg",
  },
];

export function Doors() {
  const over = useEventOver();
  return (
    <section id="doors" className="relative scroll-mt-24 bg-canvas py-24 sm:py-32">
      <div className="container">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow text-ember-text">Three doors. One family.</p>
          <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-fg sm:text-6xl">How can we help you?</h2>
          <p className="mt-5 text-lg text-fg/65">Pick the door that fits. It takes about three minutes, and everything you share stays with the counselling team.</p>
        </Reveal>

        <div className="mt-16 grid gap-5 lg:grid-cols-3">
          {DOORS.map((d, i) => (
            <Reveal key={d.to} delay={i * 0.1}>
              <Link
                to={d.to}
                className="dark group relative flex h-[440px] flex-col justify-end overflow-hidden rounded-3xl border border-fg/10 p-7 transition duration-500 hover:-translate-y-1 hover:border-gold/50 sm:h-[500px]"
              >
                <img src={d.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-60 transition duration-700 group-hover:scale-105 group-hover:opacity-75" />
                <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/80 to-canvas/10" />
                <div className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-gold via-ember to-transparent transition duration-500 group-hover:scale-x-100" />
                <div className="relative">
                  <span className="mb-6 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-brand backdrop-blur">
                    <d.icon className="h-6 w-6" />
                  </span>
                  <p className="eyebrow text-brand/80">{d.eyebrow}</p>
                  <h3 className="mt-2 font-display text-2xl font-bold text-fg sm:text-3xl">{d.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-fg/70">{over && d.bodyAfter ? d.bodyAfter : d.body}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand">
                    {d.cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- scripture ---------------- */
/** Verses on counsel, in turn. Each one writes itself in word by word, then gives way to the next. */
const VERSES = [
  { text: "Where no counsel is, the people fall: but in the multitude of counsellors there is safety.", ref: "Proverbs 11:14" },
  { text: "Counsel in the heart of man is like deep water; but a man of understanding will draw it out.", ref: "Proverbs 20:5" },
  { text: "I will instruct thee and teach thee in the way which thou shalt go: I will guide thee with mine eye.", ref: "Psalm 32:8" },
  { text: "Without counsel purposes are disappointed: but in the multitude of counsellors they are established.", ref: "Proverbs 15:22" },
  { text: "Come unto me, all ye that labour and are heavy laden, and I will give you rest.", ref: "Matthew 11:28" },
  { text: "Hear counsel, and receive instruction, that thou mayest be wise in thy latter end.", ref: "Proverbs 19:20" },
  { text: "Bear ye one another's burdens, and so fulfil the law of Christ.", ref: "Galatians 6:2" },
  { text: "His name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.", ref: "Isaiah 9:6" },
];
const HOLD_MS = 3000;
/** Words that catch the light: drawn in the flyer's gold with a slow shimmer. */
const KEYWORDS = /^(counsel|counsellors?|wonderful|guide|rest|burdens|safety|wise|understanding|instruct|instruction|peace|established)$/i;
/** Where the glow behind the verse drifts to for each verse (px from centre, and size). */
const GLOW = [
  { x: -120, y: -30, s: 1 },
  { x: 140, y: 20, s: 1.15 },
  { x: 0, y: -60, s: 0.9 },
  { x: -160, y: 40, s: 1.1 },
  { x: 120, y: -40, s: 1.2 },
  { x: -40, y: 50, s: 0.95 },
  { x: 160, y: 0, s: 1.05 },
  { x: 0, y: 0, s: 1.3 },
];

export function Scripture() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = !!useReducedMotion();
  const inView = useInView(ref, { amount: 0.4 });
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false); // the pause button
  const [hover, setHover] = useState(false); // mouse or keyboard focus inside
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);
  useEffect(() => {
    const on = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", on);
    return () => document.removeEventListener("visibilitychange", on);
  }, []);
  const running = inView && !paused && !hover && !hidden;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setI((n) => (n + 1) % VERSES.length), HOLD_MS);
    return () => window.clearTimeout(t);
  }, [running, i]);
  const glow = GLOW[i % GLOW.length];

  return (
    <section className="relative isolate overflow-hidden bg-canvas-2 py-28 sm:py-40" aria-label="Scripture on counsel">
      {/* Light: a warm glow that drifts behind each new verse, a slow breathing halo, and rising embers */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(246,139,30,.10),transparent_60%)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -z-0 -ml-[16rem] -mt-[16rem] h-[32rem] w-[32rem] sm:-ml-[22rem] sm:-mt-[22rem] sm:h-[44rem] sm:w-[44rem]">
        <motion.div
          className="h-full w-full rounded-full bg-[radial-gradient(circle,rgba(251,170,26,.28),rgba(246,139,30,.08)_45%,transparent_70%)] blur-2xl"
          animate={reduce ? undefined : { x: glow.x, y: glow.y, scale: glow.s }}
          transition={{ duration: 2.6, ease: "easeInOut" }}
        />
      </div>
      <div aria-hidden className="scripture-breathe pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-64 max-w-3xl -translate-y-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,215,122,.10),transparent_70%)]" />
      <Embers density={28} className="pointer-events-none absolute inset-0 h-full w-full opacity-70" />

      <div
        ref={ref}
        className="container relative max-w-5xl text-center"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        {/* A large gold quotation mark that blooms in with each verse */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-20 flex justify-center sm:-top-28">
          <AnimatePresence initial={false}>
            <motion.span
              key={i}
              className="text-metal absolute font-display text-[9rem] leading-none sm:text-[13rem]"
              initial={reduce ? { opacity: 0.14 } : { opacity: 0, scale: 0.5, rotate: -12, y: 20 }}
              animate={{ opacity: 0.14, scale: 1, rotate: 0, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.25, rotate: 6 }}
              transition={{ duration: reduce ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              “
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="grid">
          {/* Invisible copies of every verse hold the height of the longest, so the section never jumps */}
          {VERSES.map((v) => (
            <div key={v.ref} aria-hidden className="invisible [grid-area:1/1]">
              <VerseText verse={v} />
            </div>
          ))}
          <AnimatePresence initial={false}>
            <Verse key={i} verse={VERSES[i]!} fx={FX[i % FX.length]!} play={inView || reduce} reduce={reduce} />
          </AnimatePresence>
        </div>

        <div className="relative mt-10 flex items-center justify-center gap-3">
          <div className="flex items-center gap-2" role="tablist" aria-label="Choose a verse">
            {VERSES.map((v, n) => (
              <button
                key={v.ref}
                type="button"
                role="tab"
                aria-selected={n === i}
                aria-label={v.ref}
                onClick={() => setI(n)}
                className={`relative h-1.5 overflow-hidden rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${n === i ? "w-10 bg-fg/20" : "w-1.5 bg-fg/25 hover:bg-fg/50"}`}
              >
                {n === i && (
                  <motion.span
                    key={`${i}-${running}`}
                    className="absolute inset-y-0 left-0 bg-brand"
                    initial={{ width: running && !reduce ? "0%" : "100%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: running && !reduce ? HOLD_MS / 1000 : 0, ease: "linear" }}
                  />
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play verses" : "Pause verses"}
            className="grid h-8 w-8 place-items-center rounded-full text-fg/60 transition hover:bg-fg/10 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </section>
  );
}

type VerseT = { text: string; ref: string };
const verseCls = "font-display text-3xl font-semibold leading-[1.25] sm:text-5xl lg:text-6xl";

/** Static text, used to reserve the section's height. */
function VerseText({ verse }: { verse: VerseT }) {
  return (
    <figure>
      <blockquote className={verseCls}>{verse.text}</blockquote>
      <figcaption className="eyebrow mt-8">{verse.ref}</figcaption>
    </figure>
  );
}

type Ease = [number, number, number, number];
const EASE: Ease = [0.22, 1, 0.36, 1];
type Pose = Record<string, string | number | (string | number)[]>;
type Fx = {
  /** Which words go first: in reading order, from the centre outwards, or from both ends inwards */
  order: "start" | "centre" | "ends";
  step: number;
  from: (n: number) => Pose;
  to?: Pose;
  move: Record<string, unknown>;
  away: Pose;
};
const settled: Pose = { opacity: 1, x: 0, y: 0, scale: 1, scaleY: 1, rotate: 0, rotateX: 0, filter: "blur(0px)" };

/** One entrance per verse, in VERSES order, each drawn from what the verse says. */
const FX: Fx[] = [
  // Proverbs 11:14, safety in many counsellors: words rise and stand upright, one after another
  { order: "start", step: 0.03, from: () => ({ opacity: 0, y: 28, rotateX: -70, filter: "blur(10px)" }), move: { duration: 0.6, ease: EASE }, away: { opacity: 0, y: -22, rotateX: 25, filter: "blur(8px)" } },
  // Proverbs 20:5, deep water drawn out: words surface from below like a ripple from the centre, then sink back
  { order: "centre", step: 0.04, from: () => ({ opacity: 0, y: 46, scaleY: 0.55, filter: "blur(6px)" }), move: { type: "spring", stiffness: 110, damping: 13 }, away: { opacity: 0, y: 34, filter: "blur(8px)" } },
  // Psalm 32:8, the way thou shalt go: words are led in from the left and move on to the right
  { order: "start", step: 0.035, from: () => ({ opacity: 0, x: -56, filter: "blur(4px)" }), move: { duration: 0.55, ease: EASE }, away: { opacity: 0, x: 56, filter: "blur(4px)" } },
  // Proverbs 15:22, purposes established: words drop into place and settle with a small bounce
  { order: "start", step: 0.03, from: () => ({ opacity: 0, y: -64, rotate: -6 }), move: { type: "spring", stiffness: 260, damping: 15 }, away: { opacity: 0, y: 40, rotate: 4 } },
  // Matthew 11:28, I will give you rest: a slow exhale, words soften into focus from the centre
  { order: "centre", step: 0.05, from: () => ({ opacity: 0, scale: 1.3, filter: "blur(14px)" }), move: { duration: 1, ease: "easeOut" }, away: { opacity: 0, scale: 0.92, filter: "blur(10px)" } },
  // Proverbs 19:20, hear counsel: words arrive like speech, quick and clear, each one landing with a small lift
  { order: "start", step: 0.045, from: () => ({ opacity: 0, y: 8, scale: 0.96 }), move: { duration: 0.3, ease: "easeOut" }, away: { opacity: 0, y: -8 } },
  // Galatians 6:2, bear one another's burdens: words come in from both sides and meet in the middle
  { order: "ends", step: 0.045, from: (n) => ({ opacity: 0, x: n % 2 ? 80 : -80, filter: "blur(6px)" }), move: { type: "spring", stiffness: 140, damping: 18 }, away: { opacity: 0, y: -20, filter: "blur(6px)" } },
  // Isaiah 9:6, Wonderful, Counsellor: the names burst out from the centre in a flash of light
  {
    order: "centre",
    step: 0.04,
    from: () => ({ opacity: 0, scale: 0.3, textShadow: "0 0 0px rgba(255,200,90,0)" }),
    to: { textShadow: ["0 0 0px rgba(255,200,90,0)", "0 0 28px rgba(255,200,90,.95)", "0 0 0px rgba(255,200,90,0)"] },
    move: { duration: 0.9, ease: EASE },
    away: { opacity: 0, scale: 1.35, filter: "blur(10px)" },
  },
];

function rank(order: Fx["order"], n: number, count: number) {
  const mid = (count - 1) / 2;
  if (order === "centre") return Math.abs(n - mid);
  if (order === "ends") return Math.min(n, count - 1 - n);
  return n;
}

/**
 * One verse, with its own entrance and exit (FX). Gold keywords shimmer, and the reference
 * arrives between two lines that draw outwards. The next verse starts as this one leaves.
 */
function Verse({ verse, fx, play, reduce }: { verse: VerseT; fx: Fx; play: boolean; reduce: boolean }) {
  const words = verse.text.split(" ");
  const base = reduce ? 0 : 0.4;
  const last = Math.max(...words.map((_, n) => rank(fx.order, n, words.length)));
  const word = reduce
    ? { hidden: { opacity: 0 }, in: { opacity: 1, transition: { duration: 0 } }, out: { opacity: 0, transition: { duration: 0 } } }
    : {
        hidden: ({ n }: { n: number }) => ({ ...fx.from(n), transition: { duration: 0 } }),
        in: ({ r }: { r: number }) => ({ ...settled, ...fx.to, transition: { ...fx.move, delay: base + r * fx.step } }),
        out: ({ r }: { r: number }) => ({ ...fx.away, transition: { duration: 0.4, ease: "easeIn", delay: r * 0.012 } }),
      };
  const after = reduce ? 0 : base + last * fx.step + 0.25;
  const caption = reduce
    ? word
    : {
        hidden: { opacity: 0, y: 10, letterSpacing: "0.6em", transition: { duration: 0 } },
        in: { opacity: 1, y: 0, letterSpacing: "0.32em", transition: { duration: 0.7, ease: EASE, delay: after } },
        out: { opacity: 0, transition: { duration: 0.25 } },
      };
  const line = reduce
    ? word
    : {
        hidden: { scaleX: 0, opacity: 0, transition: { duration: 0 } },
        in: { scaleX: 1, opacity: 1, transition: { duration: 0.7, ease: EASE, delay: after } },
        out: { scaleX: 0, opacity: 0, transition: { duration: 0.25 } },
      };

  return (
    <motion.figure className="relative [grid-area:1/1]" initial="hidden" animate={play ? "in" : "hidden"} exit="out">
      <blockquote className={verseCls} style={{ perspective: 900 }}>
        {words.map((w, n) => (
          <motion.span
            key={n}
            custom={{ n, r: rank(fx.order, n, words.length) }}
            variants={word}
            style={{ transformOrigin: "50% 100%" }}
            className={`mr-[0.25em] inline-block ${KEYWORDS.test(w.replace(/[^A-Za-z]/g, "")) ? "text-metal scripture-shimmer" : "text-fg"}`}
          >
            {w}
          </motion.span>
        ))}
      </blockquote>
      <figcaption className="eyebrow mt-8 flex items-center justify-center gap-4 text-ember-text">
        <motion.span variants={line} className="h-px w-8 origin-right bg-gradient-to-l from-brand to-transparent sm:w-14" />
        <motion.span variants={caption}>{verse.ref}</motion.span>
        <motion.span variants={line} className="h-px w-8 origin-left bg-gradient-to-r from-brand to-transparent sm:w-14" />
      </figcaption>
    </motion.figure>
  );
}

/* ---------------- how it works as a city route ---------------- */
const STOPS = [
  { title: "Tell us", body: "Fill a short form online, or hand a paper card to any counsellor at the altar.", bodyAfter: "Fill a short form online. It goes straight to the counselling team.", icon: MessageCircleHeart, time: "3 minutes" },
  { title: "Get matched", body: "We pair you with a trained counsellor who understands what you're facing.", icon: UsersRound, time: "Same day", timeAfter: "Next" },
  { title: "Meet & talk", body: "In person at the Counselling Tent, on a call, or on WhatsApp — your choice.", bodyAfter: "On a call or on WhatsApp — your choice.", icon: CalendarHeart, time: "During YMR", timeAfter: "At a time that suits you" },
  { title: "Keep walking", body: "We check in after the retreat and connect you to a church family near you.", icon: HandHeart, time: "Weeks after" },
];

export function Route() {
  const over = useEventOver();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  return (
    <section id="route" className="relative scroll-mt-24 overflow-hidden bg-canvas py-24 sm:py-32">
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(#fbaa1a_1px,transparent_1px),linear-gradient(90deg,#fbaa1a_1px,transparent_1px)] [background-size:56px_56px]" />
      <div className="container relative">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <Reveal>
            <p className="eyebrow text-ember-text">The route</p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-6xl">From one conversation to a city taken.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="max-w-lg text-lg text-fg/65 lg:ml-auto">
              Like a line across the city, every stop is planned. No one who reaches out is left at the station — the follow-up team tracks every journey to the end.
            </p>
          </Reveal>
        </div>

        <div ref={ref} className="relative mt-16">
          {/* the line */}
          <svg className="absolute left-0 top-[34px] hidden h-2 w-full lg:block" preserveAspectRatio="none" viewBox="0 0 100 2" aria-hidden>
            <line x1="0" y1="1" x2="100" y2="1" stroke="rgba(255,255,255,.08)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            <motion.line
              x1="0"
              y1="1"
              x2="100"
              y2="1"
              stroke="url(#route-g)"
              strokeWidth="3"
              vectorEffect="non-scaling-stroke"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: inView ? 1 : 0 }}
              transition={{ duration: 2.2, ease: "easeInOut" }}
            />
            <defs>
              <linearGradient id="route-g" x1="0" x2="1">
                <stop offset="0" stopColor="#fbaa1a" />
                <stop offset="1" stopColor="#e26700" />
              </linearGradient>
            </defs>
          </svg>
          <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-6">
            {STOPS.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, y: 20 }}
                animate={inView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 0.3 + i * 0.45, duration: 0.6 }}
                className="relative flex gap-5 lg:flex-col"
              >
                <span className="relative z-10 flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-full border-2 border-gold bg-canvas shadow-[0_0_0_8px_hsl(var(--canvas)),0_0_40px_rgba(246,139,30,.35)]">
                  <s.icon className="h-7 w-7 text-brand" />
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ember text-[11px] font-bold text-ink">{i + 1}</span>
                </span>
                {i < STOPS.length - 1 && <span className="absolute left-[34px] top-[70px] h-[calc(100%-30px)] w-0.5 bg-gradient-to-b from-gold/60 to-transparent lg:hidden" aria-hidden />}
                <div>
                  <p className="eyebrow text-brand/70">{over && s.timeAfter ? s.timeAfter : s.time}</p>
                  <h3 className="mt-2 font-display text-2xl font-bold">{s.title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-fg/65">{over && s.bodyAfter ? s.bodyAfter : s.body}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>

        <Reveal className="mt-20 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Lock, t: "Strictly confidential", d: "Only your counsellor and the team lead see your request." },
            { icon: ShieldCheck, t: "Trained counsellors", d: "Every counsellor is screened and briefed before the retreat." },
            { icon: Phone, t: "Your channel", d: "We reach you how you prefer — WhatsApp, call, SMS or email." },
            { icon: HeartHandshake, t: "No judgement", d: "Whatever it is, you will be heard with love." },
          ].map((p) => (
            <div key={p.t} className="glass rounded-2xl p-5">
              <p.icon className="h-5 w-5 text-brand" />
              <p className="mt-3 font-semibold">{p.t}</p>
              <p className="mt-1 text-sm text-fg/60">{p.d}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- the counselling team ---------------- */
export function Team() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      v.muted = false;
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };
  return (
    <section id="team" className="relative scroll-mt-24 border-t border-fg/5 bg-canvas py-24 sm:py-32">
      <div className="container">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <Reveal>
            <p className="eyebrow text-ember-text">The team</p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-6xl">The people in the Counselling Tent.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="max-w-lg text-lg text-fg/65 lg:ml-auto">
              Pastors, ministers and trained volunteers who give their retreat to listen, pray and walk with every person who reaches out — at the altar, in the tent and long after.
            </p>
          </Reveal>
        </div>

        <div className="mt-14 grid gap-4 lg:grid-cols-12">
          <Reveal className="dark relative overflow-hidden rounded-3xl border border-fg/10 text-fg lg:col-span-8">
            <img
              src="/team/counselling-team.jpg"
              alt="The YMR Counselling and Follow-up team together in the auditorium"
              loading="lazy"
              width={1080}
              height={810}
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-6 pt-20">
              <p className="font-display text-xl font-bold">Counselling &amp; Follow-up</p>
              <p className="text-sm text-fg/65">Young Ministers Retreat</p>
            </div>
          </Reveal>

          <Reveal delay={0.1} className="dark relative mx-auto w-full max-w-sm overflow-hidden rounded-3xl border border-fg/10 text-fg lg:col-span-4 lg:max-w-none">
            <video
              ref={video}
              src="/videos/counselling-department.mp4"
              poster="/team/counselling-department-poster.jpg"
              className="aspect-[464/832] w-full cursor-pointer object-cover object-top lg:absolute lg:inset-0 lg:aspect-auto lg:h-full"
              playsInline
              preload="none"
              onClick={toggle}
              onEnded={() => setPlaying(false)}
            />
            <div className={cn("pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent transition", playing && "opacity-0")} />
            <button
              onClick={toggle}
              className="group absolute bottom-6 left-6 flex items-center gap-4 text-left"
              aria-label={playing ? "Pause video" : "Play the counselling department video"}
            >
              <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-ember text-ink">
                {!playing && <span className="absolute inset-0 rounded-full bg-ember animate-pulse-ring" />}
                {playing ? <Pause className="relative h-5 w-5" /> : <Play className="relative ml-1 h-5 w-5" />}
              </span>
              {!playing && (
                <span>
                  <span className="block font-display text-lg font-bold">Meet the team</span>
                  <span className="text-sm text-fg/60">1 min</span>
                </span>
              )}
            </button>
          </Reveal>
        </div>

        <Reveal className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-fg/65">Called to listen? Counsellors and follow-up volunteers are briefed and prayed over before the retreat.</p>
          <Link to="/join" className="btn-ghost-gold shrink-0">
            Join the counselling team <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- ministers ---------------- */
export function Ministers() {
  const convener = MINISTERS.find((m) => m.role === "Convener")!;
  const rest = MINISTERS.filter((m) => m !== convener);
  return (
    <section id="ministers" className="relative scroll-mt-24 overflow-hidden bg-canvas-2 py-24 sm:py-32">
      <div className="nations-rays pointer-events-none absolute -right-1/3 top-1/2 aspect-square w-[120vmax] -translate-y-1/2 animate-spin-slow opacity-[0.04] blur-sm dark:opacity-[0.07]" />
      <div className="container relative">
        <div className="grid gap-10 lg:grid-cols-[380px_1fr]">
          <Reveal className="lg:sticky lg:top-28 lg:self-start">
            <p className="eyebrow text-ember-text">On the altar this December</p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight sm:text-5xl">Ministering at City Takers</h2>
            <p className="mt-5 text-fg/65">Twenty voices, one fire. Five days of the Word, prayer and worship at the Old Auditorium.</p>
            <figure className="dark relative mt-8 overflow-hidden rounded-3xl border border-gold/40 text-fg bg-gradient-to-b from-gold/20 to-transparent">
              <img src="/site/pastor-daniel-olawande.jpg" alt={`${convener.title} ${convener.name}`} className="aspect-[4/5] w-full object-cover object-top" />
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-5 pt-16">
                <p className="eyebrow text-brand">Convener</p>
                <p className="font-display text-2xl font-bold">
                  {convener.title} {convener.name}
                </p>
              </figcaption>
            </figure>
          </Reveal>

          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 xl:grid-cols-5">
            {rest.map((m, i) => (
              <Reveal key={m.slug} delay={(i % 5) * 0.05}>
                <figure className="dark group relative overflow-hidden rounded-2xl border border-fg/10 bg-gold-pale/90 text-fg">
                  <img
                    src={`/ministers/${m.slug}.jpg`}
                    alt={`${m.title} ${m.name}`}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover object-top transition duration-700 group-hover:scale-105"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-3 pb-3 pt-10">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand">{m.title || " "}</p>
                    <p className="text-[13px] font-semibold leading-tight text-fg">{m.name}</p>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- stats ---------------- */
function CountUp({ to, suffix = "", plain = false }: { to: number; suffix?: string; plain?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(plain ? to : 0);
  useEffect(() => {
    if (!inView || plain) return;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1600);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, plain]);
  return (
    <span ref={ref} className="tabular">
      {v}
      {suffix}
    </span>
  );
}

export function Stats() {
  return (
    <section className="relative bg-canvas py-20">
      <div className="container">
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-fg/10 bg-fg/10 lg:grid-cols-4">
          {SITE.stats.map((s) => (
            <div key={s.label} className="bg-canvas p-8 text-center sm:p-10">
              <p className="font-display text-5xl font-black text-metal sm:text-6xl">
                <CountUp to={s.value} suffix={s.suffix} plain={s.value > 1000} />
              </p>
              <p className="mt-3 text-sm uppercase tracking-[0.2em] text-fg/55">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- a decade ---------------- */
export function Decade() {
  const scroller = useRef<HTMLDivElement>(null);
  const scrollBy = (dir: number) => scroller.current?.scrollBy({ left: dir * 340, behavior: "smooth" });
  const list = [...EDITIONS].reverse();
  return (
    <section id="decade" className="relative scroll-mt-24 overflow-hidden bg-canvas-2 py-24 sm:py-32">
      <div className="container flex flex-wrap items-end justify-between gap-6">
        <Reveal>
          <p className="eyebrow text-ember-text">2017 → 2026</p>
          <h2 className="mt-4 font-display text-4xl font-bold sm:text-6xl">A decade of fire</h2>
          <p className="mt-4 max-w-lg text-fg/65">Ten Decembers, ten themes — and a counselling team that has grown with every one of them.</p>
        </Reveal>
        <div className="flex gap-2">
          <button onClick={() => scrollBy(-1)} aria-label="Previous editions" className="flex h-12 w-12 items-center justify-center rounded-full border border-fg/15 hover:border-gold hover:text-brand">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button onClick={() => scrollBy(1)} aria-label="Next editions" className="flex h-12 w-12 items-center justify-center rounded-full border border-fg/15 hover:border-gold hover:text-brand">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div ref={scroller} className="scrollbar-thin mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 sm:px-[max(1.5rem,calc((100vw-1360px)/2+2rem))]">
        {list.map((e) => {
          const now = e.year === 2026;
          return (
            <article
              key={e.year}
              className={cn(
                "dark group relative w-[280px] shrink-0 snap-start overflow-hidden rounded-3xl border text-fg sm:w-[320px]",
                now ? "border-gold shadow-[0_0_60px_-10px_rgba(246,139,30,.6)]" : "border-fg/10",
              )}
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-fg/5">
                <img src={e.flyer} alt={`YMR ${e.year} — ${e.theme} flyer`} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-black/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-fg">
                  Edition {e.number}
                </span>
                {now && <span className="absolute right-4 top-4 rounded-full bg-ember px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-ink">This year</span>}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <p className={cn("font-display text-6xl font-black leading-none", now ? "text-metal" : "outline-text")}>{e.year}</p>
                <p className="mt-2 font-display text-lg font-semibold">{e.theme}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------- watch + gallery ---------------- */
export function Moments() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      v.muted = false;
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };
  const photos = ["/gallery/ymr-moment-06.jpg", "/gallery/ymr-moment-54.jpg", "/gallery/ymr-moment-11.jpg", "/gallery/ymr-moment-66.jpg", "/gallery/ymr-moment-25.jpg"];
  return (
    <section className="bg-canvas py-24 sm:py-32">
      <div className="container">
        <Reveal className="mb-12 max-w-2xl">
          <p className="eyebrow text-ember-text">Moments</p>
          <h2 className="mt-4 font-display text-4xl font-bold sm:text-6xl">What happens when a generation shows up.</h2>
        </Reveal>
        <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-2">
          <Reveal className="dark relative overflow-hidden rounded-3xl border border-fg/10 text-fg lg:col-span-7 lg:row-span-2">
            <video
              ref={video}
              src="/videos/ymr-promo-2.mp4"
              poster="/gallery/ymr-moment-01.jpg"
              className="h-full min-h-[320px] w-full object-cover"
              playsInline
              loop
              preload="none"
              onEnded={() => setPlaying(false)}
            />
            <div className={cn("absolute inset-0 bg-gradient-to-t from-black/80 via-transparent transition", playing && "opacity-0")} />
            <button
              onClick={toggle}
              className="group absolute bottom-6 left-6 flex items-center gap-4 text-left"
              aria-label={playing ? "Pause video" : "Play YMR highlights video"}
            >
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-ember text-ink">
                {!playing && <span className="absolute inset-0 rounded-full bg-ember animate-pulse-ring" />}
                {playing ? <Pause className="relative h-6 w-6" /> : <Play className="relative ml-1 h-6 w-6" />}
              </span>
              {!playing && (
                <span>
                  <span className="block font-display text-xl font-bold">Watch the highlights</span>
                  <span className="text-sm text-fg/60">YMR in motion</span>
                </span>
              )}
            </button>
          </Reveal>
          {photos.slice(0, 4).map((p, i) => (
            <Reveal key={p} delay={i * 0.08} className={cn("overflow-hidden rounded-3xl border border-fg/10", i < 2 ? "lg:col-span-5" : "hidden")}>
              <img src={p} alt="Moments from past YMR editions" loading="lazy" className="h-full min-h-[200px] w-full object-cover transition duration-700 hover:scale-105" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
const FAQS = [
  { q: "Is counselling only for people attending YMR in person?", a: "No. You can book a phone or WhatsApp session from anywhere. If you're at Redemption City, you can also walk into the Counselling Tent by the Old Auditorium during the retreat.", aAfter: "No. Anyone can ask for counselling, from anywhere. We'll talk with you on a call or on WhatsApp." },
  { q: "Who will see what I write?", a: "Only the counsellor assigned to you and the counselling team lead. We never share your details outside the team, and you can ask us to delete your information at any time." },
  { q: "Who are the counsellors?", a: "Pastors, ministers and trained volunteers from the YMR family who are screened, briefed and prayed over before the retreat. Some are certified professional counsellors." },
  { q: "I gave my life to Christ. What happens next?", a: "Register as a new believer. Within a few days a follow-up counsellor will reach out to pray with you, share a simple first-steps plan and help you find a church family near you." },
  { q: "Is there a cost?", a: "Never. Counselling and follow-up are completely free." },
  { q: "What if I'm in crisis right now?", a: "If you are in immediate danger or thinking of harming yourself, please contact local emergency services or go to the nearest hospital right away. In Nigeria you can call 112. Then reach out to us — we will stand with you." },
];

export function Faq() {
  const over = useEventOver();
  return (
    <section id="faq" className="scroll-mt-24 bg-canvas-2 py-24 sm:py-32">
      <div className="container grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <Reveal>
          <p className="eyebrow text-ember-text">Questions</p>
          <h2 className="mt-4 font-display text-4xl font-bold sm:text-5xl">Good to know</h2>
          <p className="mt-5 text-fg/65">
            Still unsure? Email <a className="text-brand underline-offset-4 hover:underline" href={`mailto:${SITE.email}`}>{SITE.email}</a>.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <Accordion type="single" collapsible className="divide-y divide-white/10 border-y border-fg/10">
            {FAQS.map((f, i) => (
              <AccordionItem key={f.q} value={`f${i}`} className="border-0">
                <AccordionTrigger className="py-6 text-left text-lg font-semibold hover:text-brand hover:no-underline">{f.q}</AccordionTrigger>
                <AccordionContent className="pb-6 text-base leading-relaxed text-fg/65">{over && f.aAfter ? f.aAfter : f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- venue + final CTA ---------------- */
export function Venue() {
  const { phase } = useCountdown();
  return (
    <section className="relative overflow-hidden bg-canvas py-24 sm:py-32">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(246,139,30,.18),transparent_60%)]" />
      <div className="container relative">
        <div className="grid items-center gap-10 overflow-hidden rounded-[2rem] border border-gold/25 bg-gradient-to-br from-fg/[0.06] to-fg/[0.01] p-8 sm:p-12 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="eyebrow text-ember-text">{phase === "after" ? "Take your city" : "See you in the city"}</p>
            <h2 className="mt-4 font-display text-4xl font-black leading-[0.95] sm:text-6xl">
              Your city.
              <br />
              <span className="text-metal">Your turn.</span>
            </h2>
            <p className="mt-6 max-w-md text-lg text-fg/70">
              {SITE.dates}
              <br />
              {SITE.venue}, {SITE.address}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/counselling" className="btn-ember">
                Book counselling <ArrowRight className="h-4 w-4" />
              </Link>
              {phase !== "after" && (
                <a href={SITE.mapUrl} target="_blank" rel="noreferrer" className="btn-ghost-gold">
                  <MapPin className="h-4 w-4" /> Directions <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
          <div className="flex flex-col items-center gap-6 lg:items-end">
            <Countdown />
            {phase === "before" && (
              <a href={SITE.registerUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-fg/70 underline-offset-4 hover:text-brand hover:underline">
                Not registered for YMR 2026 yet? Register ↗
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
