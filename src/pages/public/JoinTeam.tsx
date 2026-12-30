import { useState } from "react";
import { Chips, Field, FormShell, NavButtons, SearchSelect, StepPanel, Stepper, SuccessCard, inputCls } from "@/components/forms/FormKit";
import { DENOMINATION_ALIASES } from "@/config/churches";
import { COUNTRY_ALIASES } from "@/config/countries";
import { eventIsOver } from "@/config/editions";
import { BRIEFING, briefingIsAhead, COUNTRIES, DENOMINATIONS, NIGERIAN_STATES } from "@/config/site";
import { Link } from "react-router-dom";
import { ApiError, api } from "@/data/api";
import type { Gender } from "@/types";
import { isEmail, isPhone, useStepForm } from "./useStepForm";

const STEPS = ["About you", "Experience", "Availability", "Your login"];
const SPECIALTIES = ["Youth & campus", "New believers", "Marriage", "Family", "Career", "Grief", "Addiction recovery", "Mental wellbeing", "Prayer", "Other"] as const;

/** What they ticked plus anything typed under Other (commas separate several), without repeats. */
function areas(ticked: string[], other: string): string[] {
  const typed = ticked.includes("Other") ? other.split(",").map((x) => x.trim()).filter(Boolean) : [];
  const out = ticked.filter((x) => x !== "Other");
  for (const t of typed) {
    const listed = SPECIALTIES.find((s) => s !== "Other" && s.toLowerCase() === t.toLowerCase());
    const value = listed ?? t;
    if (!out.some((x) => x.toLowerCase() === value.toLowerCase())) out.push(value);
  }
  return out.slice(0, 20);
}

const BriefingNote = () => (
  <p className="text-sm">
    Counsellors' briefing: {BRIEFING.day}, {BRIEFING.time}, {BRIEFING.place}.
  </p>
);

type V = {
  name: string;
  email: string;
  phone_number: string;
  gender: Gender | "";
  nationality: string;
  state: string;
  denomination: string;
  years_of_experience: string;
  has_certification: boolean;
  specialties: string[];
  specialty_other: string;
  will_attend: boolean;
  briefing: boolean | null;
  password: string;
  confirm: string;
};

const CHURCHES = DENOMINATIONS.filter((d) => d !== "I don't attend a church yet");

export default function JoinTeam() {
  // Decided once, so the question can't vanish while someone is filling the form
  const [askBriefing] = useState(() => briefingIsAhead());
  const [over] = useState(() => eventIsOver());
  const notThere = over ? "No" : "No — I can serve remotely";
  const f = useStepForm<V>(
    { name: "", email: "", phone_number: "", gender: "", nationality: "Nigeria", state: "", denomination: "", years_of_experience: "", has_certification: false, specialties: [], specialty_other: "", will_attend: true, briefing: null, password: "", confirm: "" },
    [
      (v) => ({
        name: v.name.trim().split(/\s+/).length < 2 ? "Please enter your full name" : undefined,
        email: !isEmail(v.email) ? "We need a valid email to create your portal access" : undefined,
        phone_number: !isPhone(v.phone_number) ? "Enter a valid phone number" : undefined,
        gender: !v.gender ? "Please choose one" : undefined,
        nationality: !v.nationality.trim() ? "Please tell us your nationality" : undefined,
      }),
      (v) => ({
        specialties: v.specialties.length === 0 ? "Pick at least one area" : undefined,
        specialty_other: v.specialties.includes("Other") && !areas(["Other"], v.specialty_other).length ? "Tell us in a few words" : undefined,
      }),
      (v) => ({ briefing: askBriefing && v.briefing === null ? "Please choose one" : undefined }),
      (v) => ({
        password: v.password.length < 8 ? "Use at least 8 characters" : undefined,
        confirm: v.confirm !== v.password ? "Passwords don't match" : undefined,
      }),
    ],
  );
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<null | "pending" | "returning">(null);
  const [error, setError] = useState<string | null>(null);
  const v = f.values;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.last) return void f.next();
    if (!f.validateCurrent()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.auth.signup({
        name: v.name.trim(),
        email: v.email.trim(),
        password: v.password,
        phone_number: v.phone_number,
        gender: (v.gender || null) as Gender | null,
        state: v.state || null,
        denomination: v.denomination || null,
        years_of_experience: Number(v.years_of_experience) || 0,
        has_certification: v.has_certification,
        specialties: areas(v.specialties, v.specialty_other),
        will_attend: v.will_attend,
        nationality: v.nationality.trim() || null,
        attending_briefing: askBriefing ? v.briefing : null,
      });
      setDone(result.status);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormShell
      image="/site/expect-worship.jpg"
      eyebrow="Serve · Counselling & Follow-up team"
      title={
        <>
          Help a generation <span className="text-metal">take their city.</span>
        </>
      }
      verse="Bear ye one another's burdens, and so fulfil the law of Christ."
      verseRef="Galatians 6:2"
    >
      {done === "returning" ? (
        <SuccessCard title="Welcome back!">
          <p>We already had you on the counselling team, so we've updated your details and added you to the <strong className="text-fg">YMR 2026</strong> team.</p>
          <p>
            Sign in to the team portal with your <strong className="text-fg">existing password</strong>. Never set one, or forgotten it? Use{" "}
            <Link to="/forgot-password" className="font-semibold text-brand hover:underline">Forgot password</Link> and we'll email you a link.
          </p>
          {askBriefing && <BriefingNote />}
          <Link to="/login" className="btn-ember mt-2 inline-flex !py-3">Sign in</Link>
        </SuccessCard>
      ) : done ? (
        <SuccessCard title="Application received">
          <p>Thank you for offering to serve. Your account is now <strong className="text-fg">awaiting approval</strong> from a super admin.</p>
          <p>Once you're approved you'll get an email, and you can sign in to the team portal with the email and password you just chose.</p>
          {askBriefing && <BriefingNote />}
        </SuccessCard>
      ) : (
        <form onSubmit={submit} noValidate>
          <Stepper steps={STEPS} current={f.step} />
          <StepPanel stepKey={f.step}>
            {f.step === 0 && (
              <>
                <h2 className="font-display text-3xl font-bold">Tell us about you</h2>
                <Field label="Full name" error={f.errors.name}>
                  <input className={inputCls} autoComplete="name" value={v.name} onChange={(e) => f.set("name", e.target.value)} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Email" error={f.errors.email}>
                    <input className={inputCls} type="email" autoComplete="email" value={v.email} onChange={(e) => f.set("email", e.target.value)} />
                  </Field>
                  <Field label="Phone" error={f.errors.phone_number}>
                    <input className={inputCls} type="tel" autoComplete="tel" value={v.phone_number} onChange={(e) => f.set("phone_number", e.target.value)} />
                  </Field>
                </div>
                <Field label="Gender" error={f.errors.gender}>
                  <Chips options={["Female", "Male"] as const} value={v.gender || null} onChange={(x) => f.set("gender", x as Gender)} />
                </Field>
                <Field label="Nationality" error={f.errors.nationality} hint="Search, or type your country.">
                  <SearchSelect value={v.nationality} onChange={(x) => f.set("nationality", x)} options={COUNTRIES} aliases={COUNTRY_ALIASES} placeholder="Search countries" />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="State" optional>
                    <select className={inputCls} value={v.state} onChange={(e) => f.set("state", e.target.value)}>
                      <option value="">Select</option>
                      {NIGERIAN_STATES.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Church / denomination" optional hint="Search, or type your church's name.">
                    <SearchSelect value={v.denomination} onChange={(x) => f.set("denomination", x)} options={CHURCHES} aliases={DENOMINATION_ALIASES} placeholder="Search churches" />
                  </Field>
                </div>
              </>
            )}
            {f.step === 1 && (
              <>
                <h2 className="font-display text-3xl font-bold">Your experience</h2>
                <Field label="Years of counselling or ministry experience" optional>
                  <input className={inputCls} type="number" min={0} max={60} value={v.years_of_experience} onChange={(e) => f.set("years_of_experience", e.target.value)} />
                </Field>
                <Field label="Do you hold a professional counselling certification?">
                  <Chips options={["Yes", "No"] as const} value={v.has_certification ? "Yes" : "No"} onChange={(x) => f.set("has_certification", x === "Yes")} />
                </Field>
                <Field label="Areas you're comfortable counselling in" error={f.errors.specialties} hint="Not on the list? Choose Other and tell us.">
                  <Chips multiple options={SPECIALTIES} value={v.specialties} onChange={(x) => f.set("specialties", x as string[])} />
                </Field>
                {v.specialties.includes("Other") && (
                  <Field label="What else can you help with?" error={f.errors.specialty_other} hint="Use commas if there's more than one.">
                    <input className={inputCls} value={v.specialty_other} maxLength={120} onChange={(e) => f.set("specialty_other", e.target.value)} placeholder="e.g. Finances, Single parents" autoFocus />
                  </Field>
                )}
              </>
            )}
            {f.step === 2 && (
              <>
                <h2 className="font-display text-3xl font-bold">Availability</h2>
                <Field label={over ? "Were you at YMR 2026 in person (Dec 26 – 30)?" : "Will you be at YMR 2026 in person (Dec 26 – 30)?"}>
                  <Chips options={["Yes", notThere]} value={v.will_attend ? "Yes" : notThere} onChange={(x) => f.set("will_attend", x === "Yes")} />
                </Field>
                {askBriefing && (
                  <Field label={`Can you attend the counsellors' briefing on ${BRIEFING.short}?`} hint={`${BRIEFING.time}, ${BRIEFING.place}`} error={f.errors.briefing}>
                    <Chips options={["Yes", "No"] as const} value={v.briefing === null ? null : v.briefing ? "Yes" : "No"} onChange={(x) => f.set("briefing", x === "Yes")} />
                  </Field>
                )}
              </>
            )}
            {f.step === 3 && (
              <>
                <h2 className="font-display text-3xl font-bold">Choose your password</h2>
                <p className="text-fg/65">
                  You'll use <strong className="text-fg">{v.email || "your email"}</strong> and this password to sign in to the team portal once a super admin approves your account.
                </p>
                <Field label="Password" error={f.errors.password} hint="At least 8 characters">
                  <input className={inputCls} type="password" autoComplete="new-password" value={v.password} onChange={(e) => f.set("password", e.target.value)} />
                </Field>
                <Field label="Confirm password" error={f.errors.confirm}>
                  <input className={inputCls} type="password" autoComplete="new-password" value={v.confirm} onChange={(e) => f.set("confirm", e.target.value)} />
                </Field>
                {error && (
                  <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                    {error}
                  </p>
                )}
                <p className="text-sm text-fg/55">
                  Already on the team?{" "}
                  <Link to="/login" className="font-semibold text-brand hover:underline">
                    Sign in
                  </Link>
                </p>
              </>
            )}
          </StepPanel>
          <NavButtons step={f.step} last={f.last} onBack={f.back} busy={busy} submitLabel="Submit application" />
        </form>
      )}
    </FormShell>
  );
}
