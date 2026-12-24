import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthProvider";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { AGE_GROUPS, COUNSELLING_TOPICS, COUNTRIES, DENOMINATIONS, NIGERIAN_STATES } from "@/config/site";
import { useEdition } from "@/context/EditionContext";
import { api, ApiError } from "@/data/api";
import { useInvalidate, useStaff } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { AgeGroup, Counsellee, Gender } from "@/types";

const MODES = ["In person at YMR", "Phone call", "WhatsApp"] as const;
export const fieldCls = "h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground outline-none focus:border-ember/60";
export const labelCls = "space-y-1.5 text-xs font-medium text-muted-foreground";

const EMPTY = {
  name: "",
  phone_number: "",
  email: "",
  gender: "",
  age_group: "",
  country: "Nigeria",
  state: "",
  address: "",
  denomination: "",
  occupation: "",
  topics: [] as string[],
  topic_other: "",
  preferred_mode: "In person at YMR" as (typeof MODES)[number],
  counselling_reason: "",
  assigned_to: "",
};

/** Searchable lists that also take a typed answer, for the portal's forms. */
export function PortalLists() {
  return (
    <>
      <datalist id="ymr-countries">
        {COUNTRIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="ymr-churches">
        {DENOMINATIONS.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </>
  );
}

/** Staff fill in a counselling request for someone (a paper card, a walk-in, a phone call). */
export function CounselleeForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const { year } = useEdition();
  const staff = useStaff();
  const invalidate = useInvalidate();
  const [v, setV] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const team = (staff.data ?? []).filter((s) => s.status === "active" && s.editions.includes(year));
  const set = <K extends keyof typeof EMPTY>(k: K, val: (typeof EMPTY)[K]) => setV((x) => ({ ...x, [k]: val }));

  const save = async (another: boolean) => {
    const e: Record<string, string> = {};
    if (v.name.trim().length < 2) e.name = "Enter their name";
    if (!v.phone_number.trim() && !v.email.trim()) e.phone_number = "Add a phone number or email so they can be reached";
    if (v.counselling_reason.trim().length < 3) e.counselling_reason = "Write what they'd like counselling for";
    if (v.topics.includes("Other") && !v.topic_other.trim()) e.topic_other = "Say what it is in a few words";
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const c = await api.counsellees.create(
        {
          edition: year,
          name: v.name.trim(),
          gender: (v.gender || null) as Gender | null,
          email: v.email.trim() || null,
          phone_number: v.phone_number.trim() || null,
          date_of_birth: null,
          age_group: (v.age_group || null) as AgeGroup | null,
          relationship_status: null,
          country: v.country.trim() || null,
          state: v.state.trim() || null,
          address: v.address.trim() || null,
          nearest_bus_stop: null,
          is_student: false,
          school: null,
          occupation: v.occupation.trim() || null,
          denomination: v.denomination.trim() || null,
          counselling_reason: v.counselling_reason.trim(),
          topics: v.topics,
          topic_other: v.topics.includes("Other") ? v.topic_other.trim() : null,
          preferred_mode: v.preferred_mode,
          source: "manual",
        } as Parameters<typeof api.counsellees.create>[0],
        user!.name,
      );
      if (v.assigned_to) await api.counsellees.update([c.id], { assigned_to: v.assigned_to, status: "assigned" } as Partial<Counsellee>, user!.name);
      await invalidate();
      toast.success(`Saved ${c.name}`, { description: `Reference ${c.reference}${v.assigned_to ? ` · assigned to ${team.find((s) => s.id === v.assigned_to)?.name}` : ""}` });
      setV(another ? { ...EMPTY, assigned_to: v.assigned_to } : EMPTY);
      if (!another) onClose();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const err = (k: string) => errors[k] && <span className="block text-[11px] text-status-critical">{errors[k]}</span>;

  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader className="text-left">
          <SheetTitle className="font-display text-xl">New counsellee</SheetTitle>
          <SheetDescription>For a paper form, a walk-in at the tent or a phone call. Saved into YMR {year}; topics and urgency are picked up from what you write.</SheetDescription>
        </SheetHeader>
        <PortalLists />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className={cn(labelCls, "sm:col-span-2")}>
            Full name
            <input className={fieldCls} value={v.name} onChange={(e) => set("name", e.target.value)} autoFocus />
            {err("name")}
          </label>
          <label className={labelCls}>
            Phone
            <input className={fieldCls} type="tel" value={v.phone_number} onChange={(e) => set("phone_number", e.target.value)} />
            {err("phone_number")}
          </label>
          <label className={labelCls}>
            Email
            <input className={fieldCls} type="email" value={v.email} onChange={(e) => set("email", e.target.value)} />
          </label>
          <label className={labelCls}>
            Gender
            <select className={fieldCls} value={v.gender} onChange={(e) => set("gender", e.target.value)}>
              <option value="">—</option>
              <option>Female</option>
              <option>Male</option>
            </select>
          </label>
          <label className={labelCls}>
            Age group
            <select className={fieldCls} value={v.age_group} onChange={(e) => set("age_group", e.target.value)}>
              <option value="">—</option>
              {AGE_GROUPS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Country
            <input className={fieldCls} list="ymr-countries" value={v.country} onChange={(e) => set("country", e.target.value)} placeholder="Search or type" />
          </label>
          <label className={labelCls}>
            {v.country === "Nigeria" ? "State" : "City / region"}
            {v.country === "Nigeria" ? (
              <select className={fieldCls} value={v.state} onChange={(e) => set("state", e.target.value)}>
                <option value="">—</option>
                {NIGERIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            ) : (
              <input className={fieldCls} value={v.state} onChange={(e) => set("state", e.target.value)} />
            )}
          </label>
          <label className={labelCls}>
            Church / denomination
            <input className={fieldCls} list="ymr-churches" value={v.denomination} onChange={(e) => set("denomination", e.target.value)} placeholder="Search or type" />
          </label>
          <label className={labelCls}>
            Occupation
            <input className={fieldCls} value={v.occupation} onChange={(e) => set("occupation", e.target.value)} />
          </label>
          <label className={cn(labelCls, "sm:col-span-2")}>
            Address or area
            <input className={fieldCls} value={v.address} onChange={(e) => set("address", e.target.value)} />
          </label>

          <div className={cn(labelCls, "sm:col-span-2")}>
            Areas they'd like to talk about
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {COUNSELLING_TOPICS.map((t) => {
                const on = v.topics.includes(t);
                return (
                  <button
                    type="button"
                    key={t}
                    aria-pressed={on}
                    onClick={() => set("topics", on ? v.topics.filter((x) => x !== t) : [...v.topics, t])}
                    className={cn("rounded-full border px-2.5 py-1 text-xs", on ? "border-ember bg-ember/10 font-semibold text-foreground" : "text-muted-foreground hover:border-foreground/30")}
                  >
                    {on && <Check className="mr-1 inline h-3 w-3" />}
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
          {v.topics.includes("Other") && (
            <label className={cn(labelCls, "sm:col-span-2")}>
              Other, in a few words
              <input className={fieldCls} value={v.topic_other} maxLength={200} onChange={(e) => set("topic_other", e.target.value)} />
              {err("topic_other")}
            </label>
          )}
          <label className={cn(labelCls, "sm:col-span-2")}>
            Reason for counselling
            <textarea
              className={cn(fieldCls, "h-auto min-h-[14rem] resize-y py-2.5 leading-relaxed")}
              rows={10}
              maxLength={5000}
              value={v.counselling_reason}
              onChange={(e) => set("counselling_reason", e.target.value)}
              placeholder="Their own account, as fully as they gave it: what's happening, for how long, and how it's affecting them."
            />
            {err("counselling_reason")}
          </label>
          <label className={labelCls}>
            Meet by
            <select className={fieldCls} value={v.preferred_mode} onChange={(e) => set("preferred_mode", e.target.value as (typeof MODES)[number])}>
              {MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className={labelCls}>
            Assign to
            <select className={fieldCls} value={v.assigned_to} onChange={(e) => set("assigned_to", e.target.value)}>
              <option value="">Not yet</option>
              {team.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="sticky bottom-0 -mx-6 mt-6 flex flex-wrap justify-end gap-2 border-t bg-background/95 px-6 py-4 backdrop-blur">
          <Button variant="outline" disabled={busy} onClick={() => save(true)}>
            Save and add another
          </Button>
          <Button disabled={busy} onClick={() => save(false)}>
            {busy ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Check className="mr-1.5 h-4 w-4" />} Save
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
