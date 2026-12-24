import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import { FormShell } from "@/components/forms/FormKit";
import { useCountdown } from "@/components/brand/Countdown";
import { SITE } from "@/config/site";

type Kind = "counselling" | "new-believer" | "join" | "portal";

const COPY: Record<Kind, { image: string; eyebrow: string; title: React.ReactNode; verse: string; verseRef: string; heading: string; body: string }> = {
  counselling: {
    image: "/site/expect-prayer.jpg",
    eyebrow: "Counselling · City Takers 2026",
    title: (
      <>
        You don't have to <span className="text-metal">carry it alone.</span>
      </>
    ),
    verse: "Come unto me, all ye that labour and are heavy laden, and I will give you rest.",
    verseRef: "Matthew 11:28",
    heading: "Online booking opens very soon",
    body: "We're putting the finishing touches to counselling bookings for City Takers. If you'd like to talk to someone now, reach the team directly — we'd love to hear from you.",
  },
  "new-believer": {
    image: "/site/expect-fire.jpg",
    eyebrow: "New believers · Welcome home",
    title: (
      <>
        Heaven is <span className="text-metal">rejoicing over you.</span>
      </>
    ),
    verse: "I say unto you, that likewise joy shall be in heaven over one sinner that repenteth, more than over ninety and nine just persons, which need no repentance.",
    verseRef: "Luke 15:7",
    heading: "Welcome to God's family!",
    body: "Online registration for new believers opens shortly. At the retreat, any counsellor can take your details on a card. Or message the follow-up team now and we'll walk your first steps with you.",
  },
  join: {
    image: "/site/expect-worship.jpg",
    eyebrow: "Serve · Counselling & Follow-up team",
    title: (
      <>
        Help a generation <span className="text-metal">take their city.</span>
      </>
    ),
    verse: "Bear ye one another's burdens, and so fulfil the law of Christ.",
    verseRef: "Galatians 6:2",
    heading: "Team sign-up opens soon",
    body: "Applications for the City Takers counselling team open with the new staff portal in the next few days. Reach the team lead below if you'd like to be told the moment it opens.",
  },
  portal: {
    image: "/gallery/ymr-moment-01.jpg",
    eyebrow: "Staff portal",
    title: (
      <>
        The portal is <span className="text-metal">almost ready.</span>
      </>
    ),
    verse: "Let all things be done decently and in order.",
    verseRef: "1 Corinthians 14:40",
    heading: "Coming soon",
    body: "",
  },
};

const WHATSAPP = `https://wa.me/${SITE.phones[0].replace(/\D/g, "")}`;

export default function Prelaunch({ kind }: { kind: Kind }) {
  const c = COPY[kind];
  const countdown = useCountdown();
  return (
    <FormShell image={c.image} eyebrow={c.eyebrow} title={c.title} verse={c.verse} verseRef={c.verseRef}>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="py-6 lg:py-16">
        {kind !== "portal" && (
        <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-brand">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember" /> Opening soon
          {countdown.phase === "before" && <span className="font-normal normal-case tracking-normal text-fg/60">· {countdown.days} days to YMR</span>}
        </span>
        )}
        <h2 className={kind === "portal" ? "font-display text-5xl font-bold leading-tight" : "mt-6 font-display text-4xl font-bold leading-tight"}>{c.heading}</h2>
        {c.body && <p className="mt-4 text-lg leading-relaxed text-fg/70">{c.body}</p>}

        {kind !== "portal" && (
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            <a href={WHATSAPP} target="_blank" rel="noreferrer" className="btn-ember !justify-start !py-3.5">
              <MessageCircle className="h-4 w-4" /> WhatsApp the team
            </a>
            <a href={`tel:${SITE.phones[0].replace(/\s/g, "")}`} className="btn-ghost-gold !justify-start !py-3.5">
              <Phone className="h-4 w-4" /> {SITE.phones[0]}
            </a>
            <a href={`mailto:${SITE.email}`} className="btn-ghost-gold !justify-start !py-3.5 sm:col-span-2">
              <Mail className="h-4 w-4" /> {SITE.email}
            </a>
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
          <Link to="/" className="font-semibold text-brand hover:underline">
            ← Back to the home page
          </Link>
          <a href={SITE.registerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-fg/65 hover:text-fg">
            Register for YMR 2026 <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </motion.div>
    </FormShell>
  );
}
