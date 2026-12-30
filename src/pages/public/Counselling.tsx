import { useState } from "react";
import { Lock } from "lucide-react";
import { Chips, Field, FormShell, NavButtons, SearchSelect, StepPanel, Stepper, SuccessCard, inputCls } from "@/components/forms/FormKit";
import { COUNTRY_ALIASES } from "@/config/countries";
import { DENOMINATION_ALIASES } from "@/config/churches";
import { eventIsOver } from "@/config/editions";
import { AGE_GROUPS, COUNSELLING_TOPICS, COUNTRIES, DENOMINATIONS, NIGERIAN_STATES } from "@/config/site";
import { toast } from "sonner";
import { ApiError, api, type PublicCounsellingResult } from "@/data/api";
import type { AgeGroup, Gender } from "@/types";
import { isEmail, isPhone, useStepForm } from "./useStepForm";

const STEPS = ["About you", "Where you're from", "How we can help", "Review"];
const MODES = ["In person at YMR", "Phone call", "WhatsApp"] as const;

type V = {
  name: string;
  gender: Gender | "";
  age_group: AgeGroup | "";
  phone_number: string;
  email: string;
  country: string;
  state: string;
  address: string;
  denomination: string;
  occupation: string;
  is_student: boolean;
  topics: string[];
  topic_other: string;
  counselling_reason: string;
  preferred_mode: (typeof MODES)[number];
};

const REASON_MAX = 5000;

export default function Counselling() {
  // Decided once, so the choices can't change while someone is filling the form
  const [over] = useState(() => eventIsOver());
  const modes = over ? MODES.filter((m) => m !== "In person at YMR") : MODES;
  const f = useStepForm<V>(
    { name: "", gender: "", age_group: "", phone_number: "", email: "", country: "Nigeria", state: "", address: "", denomination: "", occupation: "", is_student: false, topics: [], topic_other: "", counselling_reason: "", preferred_mode: over ? "WhatsApp" : "In person at YMR" },
    [
      (v) => ({
        name: v.name.trim().split(/\s+/).length < 2 ? "Please enter your first and last name" : undefined,
        gender: !v.gender ? "Please choose one" : undefined,
        phone_number: !isPhone(v.phone_number) ? "Enter a valid phone number so we can reach you" : undefined,
        email: v.email && !isEmail(v.email) ? "That email doesn't look right" : undefined,
      }),
      (v) => ({
        country: !v.country.trim() ? "Choose or type your country" : undefined,
        state: v.country === "Nigeria" && !v.state ? "Choose your state" : undefined,
      }),
      (v) => ({
        topics: v.topics.length === 0 ? "Choose at least one, or Other" : undefined,
        topic_other: v.topics.includes("Other") && !v.topic_other.trim() ? "Tell us in a few words" : undefined,
        counselling_reason: v.counselling_reason.trim().length < 10 ? "Tell us a little more (a sentence is fine)" : undefined,
      }),
      () => ({}),
    ],
  );
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<PublicCounsellingResult | null>(null);
  const v = f.values;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.last) return void f.next();
    if (!f.validateCurrent()) return;
    setBusy(true);
    try {
      const rec = await api.public.counselling({
          name: v.name.trim(),
          gender: (v.gender || null) as Gender | null,
          email: v.email.trim() || null,
          phone_number: v.phone_number.trim(),
          date_of_birth: null,
          age_group: (v.age_group || null) as AgeGroup | null,
          relationship_status: null,
          country: v.country.trim(),
          state: v.state || null,
          address: v.address || null,
          nearest_bus_stop: null,
          is_student: v.is_student,
          school: null,
          occupation: v.occupation || null,
          denomination: v.denomination.trim() || null,
          counselling_reason: v.counselling_reason.trim(),
          topics: v.topics,
          topic_other: v.topics.includes("Other") ? v.topic_other.trim() || null : null,
          preferred_mode: v.preferred_mode,
      });
      setDone(rec);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "We couldn't send your request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <FormShell
      image="/site/expect-prayer.jpg"
      eyebrow="Counselling · City Takers 2026"
      title={
        <>
          You don't have to <span className="text-metal">carry it alone.</span>
        </>
      }
      verse="Come unto me, all ye that labour and are heavy laden, and I will give you rest."
      verseRef="Matthew 11:28"
    >
      {done ? (
        <SuccessCard title="We've got you." reference={done.reference}>
          <p>Thank you, {done.first_name}. We will be in touch.</p>
          {!eventIsOver() && <p className="text-sm">You can also come to the counselling stand at the Old Auditorium during counselling hours. Mention your reference when you do.</p>}
        </SuccessCard>
      ) : (
        <form onSubmit={submit} noValidate>
          <Stepper steps={STEPS} current={f.step} />
          <StepPanel stepKey={f.step}>
            {f.step === 0 && (
              <>
                <h2 className="font-display text-3xl font-bold">Let's start with you</h2>
                <Field label="Full name" error={f.errors.name}>
                  <input className={inputCls} autoComplete="name" value={v.name} onChange={(e) => f.set("name", e.target.value)} placeholder="e.g. Adaeze Okafor" />
                </Field>
                <Field label="Gender" error={f.errors.gender}>
                  <Chips options={["Female", "Male"] as const} value={v.gender || null} onChange={(x) => f.set("gender", x as Gender)} />
                </Field>
                <Field label="Age group" optional>
                  <Chips options={AGE_GROUPS} value={v.age_group || null} onChange={(x) => f.set("age_group", x as AgeGroup)} />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Phone (WhatsApp preferred)" error={f.errors.phone_number}>
                    <input className={inputCls} type="tel" autoComplete="tel" inputMode="tel" value={v.phone_number} onChange={(e) => f.set("phone_number", e.target.value)} placeholder="0803 123 4567" />
                  </Field>
                  <Field label="Email" optional error={f.errors.email}>
                    <input className={inputCls} type="email" autoComplete="email" value={v.email} onChange={(e) => f.set("email", e.target.value)} placeholder="you@example.com" />
                  </Field>
                </div>
              </>
            )}
            {f.step === 1 && (
              <>
                <h2 className="font-display text-3xl font-bold">Where are you joining from?</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Country" error={f.errors.country} hint="Search, or type it if it isn't listed.">
                    <SearchSelect value={v.country} onChange={(x) => f.set("country", x)} options={COUNTRIES} aliases={COUNTRY_ALIASES} placeholder="Search countries" />
                  </Field>
                  {v.country === "Nigeria" ? (
                    <Field label="State" error={f.errors.state}>
                      <select className={inputCls} value={v.state} onChange={(e) => f.set("state", e.target.value)}>
                        <option value="">Select state</option>
                        {NIGERIAN_STATES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </Field>
                  ) : (
                    <Field label="City / region" optional>
                      <input className={inputCls} value={v.state} onChange={(e) => f.set("state", e.target.value)} />
                    </Field>
                  )}
                </div>
                <Field label="Address or area" optional hint="Helps us connect you with a church nearby.">
                  <input className={inputCls} value={v.address} onChange={(e) => f.set("address", e.target.value)} placeholder="e.g. Ikeja, Lagos" />
                </Field>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Church / denomination" optional hint="Search, or type your church's name.">
                    <SearchSelect value={v.denomination} onChange={(x) => f.set("denomination", x)} options={DENOMINATIONS} aliases={DENOMINATION_ALIASES} placeholder="Search churches" />
                  </Field>
                  <Field label="Occupation" optional>
                    <input className={inputCls} value={v.occupation} onChange={(e) => f.set("occupation", e.target.value)} placeholder="e.g. Nurse" />
                  </Field>
                </div>
                <label className="flex cursor-pointer items-center gap-3 text-sm text-fg/80">
                  <input type="checkbox" className="h-4 w-4 accent-[#f68b1e]" checked={v.is_student} onChange={(e) => f.set("is_student", e.target.checked)} />
                  I'm currently a student
                </label>
              </>
            )}
            {f.step === 2 && (
              <>
                <h2 className="font-display text-3xl font-bold">What would you like to talk about?</h2>
                <Field label="Choose all that apply" error={f.errors.topics} hint="Nothing here fits? Choose Other and tell us.">
                  <Chips multiple options={COUNSELLING_TOPICS} value={v.topics} onChange={(x) => f.set("topics", x as string[])} />
                </Field>
                {v.topics.includes("Other") && (
                  <Field label="What would you like to talk about?" error={f.errors.topic_other}>
                    <input className={inputCls} value={v.topic_other} maxLength={200} onChange={(e) => f.set("topic_other", e.target.value)} placeholder="In a few words, e.g. Visa and travel worries" autoFocus />
                  </Field>
                )}
                <Field
                  label="Tell us what's going on"
                  error={f.errors.counselling_reason}
                  hint={`Take your time and share as much as you can; it helps your counsellor prepare. Only your counsellor will read this. ${v.counselling_reason.length > REASON_MAX - 500 ? `${REASON_MAX - v.counselling_reason.length} characters left.` : ""}`}
                >
                  <textarea
                    className={`${inputCls} h-auto min-h-[16rem] resize-y py-3 leading-relaxed sm:min-h-[20rem]`}
                    rows={12}
                    value={v.counselling_reason}
                    onChange={(e) => f.set("counselling_reason", e.target.value)}
                    placeholder="What's on your heart? What has been happening, how long, and how it's affecting you…"
                    maxLength={REASON_MAX}
                  />
                </Field>
                <Field label={over ? "How should we reach you?" : "How would you like to meet?"}>
                  <Chips options={modes} value={v.preferred_mode} onChange={(x) => f.set("preferred_mode", x as V["preferred_mode"])} />
                </Field>
              </>
            )}
            {f.step === 3 && (
              <>
                <h2 className="font-display text-3xl font-bold">One last look</h2>
                <dl className="divide-y divide-white/10 rounded-2xl border border-fg/10 bg-fg/[0.03]">
                  {[
                    ["Name", v.name],
                    ["Phone", v.phone_number],
                    ["Email", v.email || "—"],
                    ["From", [v.state, v.country].filter(Boolean).join(", ")],
                    ["Topics", v.topics.map((t) => (t === "Other" && v.topic_other.trim() ? `Other: ${v.topic_other.trim()}` : t)).join(", ")],
                    ["Meet by", v.preferred_mode],
                  ].map(([k, val]) => (
                    <div key={k} className="flex justify-between gap-6 px-5 py-3.5 text-sm">
                      <dt className="text-fg/50">{k}</dt>
                      <dd className="text-right font-medium">{val}</dd>
                    </div>
                  ))}
                </dl>
                <p className="flex gap-3 rounded-2xl border border-gold/25 bg-gold/5 p-4 text-sm text-fg/80">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <span>
                    <span className="block font-semibold text-fg">Confidential</span>
                    Your details will be kept confidential and protected.
                  </span>
                </p>
              </>
            )}
          </StepPanel>
          <NavButtons step={f.step} last={f.last} onBack={f.back} busy={busy} submitLabel="Book my session" />
        </form>
      )}
    </FormShell>
  );
}
