import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarClock, FileText, Mail, MessageCircle, MessageSquareText, Pencil, Phone, Send, StickyNote, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthProvider";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { api } from "@/data/api";
import { useInvalidate, useStaff } from "@/hooks/queries";
import { fmtBirth, fmtDate, fmtDateTime, fmtPhone, whatsappLink } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Convert, Counsellee, CounselleeStatus, FollowUpStatus, PersonFields, TimelineEntry } from "@/types";
import { AGE_GROUPS, NIGERIAN_STATES } from "@/config/site";
import { fieldCls, labelCls, PortalLists } from "./CounselleeForm";
import { Avatar, COUNSELLEE_META, FOLLOW_UP_META, StatusPill, UrgencyPill } from "./kit";

const TL_ICON: Record<TimelineEntry["type"], typeof Phone> = {
  note: StickyNote,
  call: Phone,
  sms: MessageSquareText,
  email: Mail,
  whatsapp: MessageCircle,
  status: UserCheck,
  assignment: UserCheck,
  created: CalendarClock,
};

/** The side panel used for every person: full width on phones, roomy on bigger screens. */
export const PANEL_CLS = "w-full overflow-y-auto p-0 sm:max-w-2xl lg:max-w-3xl";

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{children}</p>;
}

export function Facts({ children }: { children: React.ReactNode }) {
  return <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border p-4 sm:grid-cols-3 sm:p-5">{children}</dl>;
}

/** One detail, label above value. `wide` spans two columns, `full` the whole row. */
export function Fact({ label, value, wide, full }: { label: string; value: React.ReactNode; wide?: boolean; full?: boolean }) {
  return (
    <div className={cn("min-w-0", wide && "col-span-2", full && "col-span-full")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium [overflow-wrap:anywhere]">{value || "—"}</dd>
    </div>
  );
}

export function ContactButtons({ phone, email }: { phone: string | null; email: string | null }) {
  return (
    <>
      {phone && (
        <Button size="sm" variant="outline" asChild>
          <a href={`tel:${phone}`}>
            <Phone className="mr-1.5 h-3.5 w-3.5" /> Call
          </a>
        </Button>
      )}
      {phone && (
        <Button size="sm" variant="outline" asChild>
          <a href={whatsappLink(phone)} target="_blank" rel="noreferrer">
            <MessageCircle className="mr-1.5 h-3.5 w-3.5" /> WhatsApp
          </a>
        </Button>
      )}
      {email && (
        <Button size="sm" variant="outline" asChild>
          <a href={`mailto:${email}`}>
            <Mail className="mr-1.5 h-3.5 w-3.5" /> Email
          </a>
        </Button>
      )}
    </>
  );
}

export function PersonSheet({ person, onClose }: { person: Convert | Counsellee | null; onClose: () => void }) {
  const { user, can } = useAuth();
  const navigate = useNavigate();
  const staff = useStaff();
  const invalidate = useInvalidate();
  const [noteText, setNoteText] = useState("");
  const [noteType, setNoteType] = useState<TimelineEntry["type"]>("call");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const p = person;
  // Admins edit anyone; a counsellor edits the counsellees assigned to them
  const mine = p?.kind === "counsellee" && !!p.assigned_to && p.assigned_to === user?.id && can("counsellees:own");
  const canAssign = p?.kind === "convert" ? can("converts:write") : can("counsellees:write");
  const writable = canAssign || mine;
  const team = (staff.data ?? []).filter((s) => s.status === "active" && (p ? s.editions.includes(p.edition) : true));
  const [report, setReport] = useState("");
  const savedReport = p?.kind === "counsellee" ? p.session_report ?? "" : "";
  useEffect(() => {
    setReport(savedReport);
    setEditing(false);
  }, [p?.id, savedReport]);

  const update = async (patch: PersonFields | Partial<Counsellee>, done = "Saved") => {
    if (!p) return false;
    setBusy(true);
    try {
      if (p.kind === "convert") await api.converts.update([p.id], patch as Partial<Convert>, user!.name);
      else await api.counsellees.update([p.id], patch as Partial<Counsellee>, user!.name);
      await invalidate();
      toast.success(done);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addNote = async () => {
    if (!p || !noteText.trim()) return;
    setBusy(true);
    try {
      await api.converts.addNote(p.id, user!.name, noteType, noteText.trim());
      setNoteText("");
      await invalidate();
      toast.success("Logged on timeline");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={!!p} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className={PANEL_CLS}>
        {p && (
          <>
            <SheetHeader className="space-y-0 border-b bg-gradient-to-br from-ember/10 to-transparent p-6 text-left sm:px-8">
              <div className="flex items-start gap-4 pr-6">
                <Avatar name={p.name} className="h-14 w-14 text-base" />
                <div className="min-w-0">
                  <SheetTitle className="font-display text-xl">{p.name}</SheetTitle>
                  <SheetDescription className="mt-1 flex flex-wrap items-center gap-2">
                    {p.kind === "convert" ? <StatusPill meta={FOLLOW_UP_META[p.follow_up_status]} /> : <StatusPill meta={COUNSELLEE_META[p.status]} />}
                    {p.kind === "counsellee" && <UrgencyPill urgency={p.urgency} />}
                    <span className="text-xs">
                      {p.kind === "convert" ? "Convert" : `Counsellee · ${p.reference}`} · YMR {p.edition}
                    </span>
                  </SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-5">
                <ContactButtons phone={p.phone_number} email={p.email} />
                {can("notifications:send") && (p.phone_number || p.email) && (
                  <Button size="sm" onClick={() => navigate("/portal/notifications?tab=compose", { state: { people: [{ id: p.id, kind: p.kind, name: p.name || "Unnamed" }] } })}>
                    <Send className="mr-1.5 h-3.5 w-3.5" /> Send a message
                  </Button>
                )}
              </div>
            </SheetHeader>

            <div className="space-y-6 p-6 sm:px-8">
              {p.kind === "counsellee" && (
                <section className="rounded-2xl border bg-muted/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Request</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{p.counselling_reason}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.topics.map((t) => (
                      <span key={t} className="rounded-full bg-background px-2.5 py-0.5 text-xs">
                        {t === "Other" && p.topic_other ? `Other: ${p.topic_other}` : t}
                      </span>
                    ))}
                    <span className="rounded-full bg-background px-2.5 py-0.5 text-xs text-muted-foreground">Prefers: {p.preferred_mode}</span>
                  </div>
                </section>
              )}

              {writable && (
                <section className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                    Status
                    {p.kind === "convert" ? (
                      <select disabled={busy} className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={p.follow_up_status} onChange={(e) => update({ follow_up_status: e.target.value as FollowUpStatus })}>
                        {Object.entries(FOLLOW_UP_META).map(([k, m]) => (
                          <option key={k} value={k}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select disabled={busy} className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground" value={p.status} onChange={(e) => update({ status: e.target.value as CounselleeStatus })}>
                        {Object.entries(COUNSELLEE_META).map(([k, m]) => (
                          <option key={k} value={k}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                  {canAssign && (
                  <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                    Assigned counsellor
                    <select
                      disabled={busy}
                      className="h-10 w-full rounded-lg border bg-background px-3 text-sm text-foreground"
                      value={p.assigned_to ?? ""}
                      onChange={(e) => update({ assigned_to: e.target.value || null, ...(p.kind === "counsellee" && p.status === "pending" && e.target.value ? { status: "assigned" as const } : {}) })}
                    >
                      <option value="">Unassigned</option>
                      {team.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  )}
                </section>
              )}

              {p.kind === "counsellee" && (writable || p.session_report) && (
                <section className="rounded-2xl border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      <FileText className="h-3.5 w-3.5" /> Session report
                    </p>
                    {p.report_updated_at && (
                      <span className="text-[11px] text-muted-foreground">
                        {p.report_by} · {fmtDateTime(p.report_updated_at)}
                      </span>
                    )}
                  </div>
                  {writable ? (
                    <>
                      <textarea
                        className="mt-3 min-h-[12rem] w-full resize-y rounded-lg border bg-background px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-ember/60"
                        rows={9}
                        maxLength={20000}
                        value={report}
                        onChange={(e) => setReport(e.target.value)}
                        placeholder="After meeting them: what you discussed, how they are, what you prayed about or advised, and any next steps or follow-up needed."
                      />
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted-foreground">Seen only by the counselling team.</span>
                        <Button size="sm" disabled={busy || report.trim() === savedReport.trim()} onClick={() => update({ session_report: report }, savedReport ? "Report updated" : "Report saved")}>
                          Save report
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{p.session_report}</p>
                  )}
                </section>
              )}

              {p.kind === "counsellee" && p.counsellor_comments && (
                <section>
                  <SectionTitle>Counsellor's comments</SectionTitle>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{p.counsellor_comments}</p>
                </section>
              )}

              <section>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Details</p>
                  {writable && !editing && (
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditing(true)}>
                      <Pencil className="mr-1 h-3 w-3" /> Edit details
                    </Button>
                  )}
                </div>
                {editing ? (
                  <DetailsForm person={p} busy={busy} onCancel={() => setEditing(false)} onSave={async (patch) => (await update(patch, "Details saved")) && setEditing(false)} />
                ) : (
                  <Facts>
                    <Fact label="Phone" value={fmtPhone(p.phone_number)} />
                    <Fact label="Email" value={p.email} wide />
                    <Fact label="Gender" value={p.gender} />
                    <Fact label="Age group" value={p.age_group} />
                    <Fact label="Date of birth" value={fmtBirth(p.date_of_birth)} />
                    <Fact label="Relationship" value={p.relationship_status} />
                    <Fact label="State" value={p.state} />
                    <Fact label="Country" value={p.country} />
                    <Fact label="Address" value={p.address} wide />
                    <Fact label="Nearest bus stop" value={p.nearest_bus_stop} />
                    <Fact label="Church" value={p.denomination} wide />
                    <Fact label="Student" value={p.is_student ? "Yes" : "No"} />
                    {(p.is_student || p.school) && <Fact label="School" value={p.school} wide />}
                    {(!p.is_student || p.occupation) && <Fact label="Occupation" value={p.occupation} />}
                    {p.kind === "convert" && <Fact label="Decision made" value={p.online ? "Online" : "At Redemption City"} />}
                    {p.kind === "convert" && <Fact label="Open to follow-up" value={p.availability_for_follow_up ? "Yes" : "No"} />}
                    {p.kind === "convert" && <Fact label="Last contacted" value={p.last_contacted_at ? fmtDateTime(p.last_contacted_at) : "Not yet"} />}
                    {p.kind === "counsellee" && <Fact label="Session" value={fmtDateTime(p.session_at)} />}
                    {!canAssign && <Fact label="Counsellor" value={p.assigned_to ? staff.data?.find((s) => s.id === p.assigned_to)?.name : "Unassigned"} />}
                    <Fact label="Captured" value={`${fmtDate(p.created_at)} · ${p.source.replace("-", " ")}`} />
                  </Facts>
                )}
              </section>

              <section>
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Journey</p>
                <ol className="relative space-y-4 border-l pl-6">
                  {[...p.notes].reverse().map((n) => {
                    const Icon = TL_ICON[n.type];
                    return (
                      <li key={n.id} className="relative">
                        <span className="absolute -left-[35px] flex h-6 w-6 items-center justify-center rounded-full border bg-card">
                          <Icon className="h-3 w-3 text-ember" />
                        </span>
                        <p className="text-sm">{n.text}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {n.by} · {fmtDateTime(n.at)}
                        </p>
                      </li>
                    );
                  })}
                </ol>
                {writable && (
                  <div className="mt-5 rounded-xl border p-3">
                    <div className="mb-2 flex flex-wrap gap-1">
                      {(["call", "whatsapp", "sms", "note"] as const).map((t) => (
                        <button key={t} onClick={() => setNoteType(t)} className={cn("rounded-full px-2.5 py-1 text-xs capitalize", noteType === t ? "bg-ember/15 font-semibold text-ember-text" : "text-muted-foreground hover:bg-accent")}>
                          {t === "sms" ? "SMS" : t === "whatsapp" ? "WhatsApp" : t}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && addNote()}
                        placeholder="Log what happened…"
                        className="h-9 flex-1 rounded-lg border bg-background px-3 text-sm outline-none focus:border-ember/60"
                      />
                      <Button size="sm" onClick={addNote} disabled={busy || !noteText.trim()} aria-label="Add to timeline">
                        <Send className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

type Draft = Record<"name" | "phone_number" | "email" | "gender" | "age_group" | "country" | "state" | "address" | "nearest_bus_stop" | "denomination" | "occupation" | "counselling_reason", string>;

/** Edit someone's details in place; only what changed is sent. */
function DetailsForm({ person: p, busy, onSave, onCancel }: { person: Convert | Counsellee; busy: boolean; onSave: (patch: Record<string, string | null>) => void; onCancel: () => void }) {
  const start: Draft = {
    name: p.name ?? "",
    phone_number: p.phone_number ?? "",
    email: p.email ?? "",
    gender: p.gender ?? "",
    age_group: p.age_group ?? "",
    country: p.country ?? "",
    state: p.state ?? "",
    address: p.address ?? "",
    nearest_bus_stop: p.nearest_bus_stop ?? "",
    denomination: p.denomination ?? "",
    occupation: p.occupation ?? "",
    counselling_reason: p.kind === "counsellee" ? p.counselling_reason ?? "" : "",
  };
  const [d, setD] = useState(start);
  const set = (k: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setD((x) => ({ ...x, [k]: e.target.value }));
  const changed = (Object.keys(d) as (keyof Draft)[]).filter((k) => d[k].trim() !== start[k].trim());
  const save = () => {
    if (!d.name.trim()) return toast.error("Name can't be empty");
    onSave(Object.fromEntries(changed.map((k) => [k, d[k].trim() || (k === "counselling_reason" ? "" : null)])));
  };
  const text = (k: keyof Draft, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <label className={cn(labelCls, wide && "col-span-2")}>
      {label}
      <input className={fieldCls} value={d[k]} onChange={set(k)} {...extra} />
    </label>
  );
  return (
    <div className="rounded-xl border p-3">
      <PortalLists />
      <div className="grid grid-cols-2 gap-3">
        {text("name", "Full name", {}, true)}
        {text("phone_number", "Phone", { type: "tel" })}
        {text("email", "Email", { type: "email" })}
        <label className={labelCls}>
          Gender
          <select className={fieldCls} value={d.gender} onChange={set("gender")}>
            <option value="">—</option>
            <option>Female</option>
            <option>Male</option>
          </select>
        </label>
        <label className={labelCls}>
          Age group
          <select className={fieldCls} value={d.age_group} onChange={set("age_group")}>
            <option value="">—</option>
            {AGE_GROUPS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        {text("country", "Country", { list: "ymr-countries", placeholder: "Search or type" })}
        {d.country === "Nigeria" ? (
          <label className={labelCls}>
            State
            <select className={fieldCls} value={d.state} onChange={set("state")}>
              <option value="">—</option>
              {NIGERIAN_STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        ) : (
          text("state", "City / region")
        )}
        {text("address", "Address or area", {}, true)}
        {text("nearest_bus_stop", "Nearest bus stop")}
        {text("occupation", "Occupation")}
        {text("denomination", "Church / denomination", { list: "ymr-churches", placeholder: "Search or type" }, true)}
        {p.kind === "counsellee" && (
          <label className={cn(labelCls, "col-span-2")}>
            Reason for counselling
            <textarea className={cn(fieldCls, "h-auto min-h-[10rem] resize-y py-2.5 leading-relaxed")} rows={7} maxLength={5000} value={d.counselling_reason} onChange={set("counselling_reason")} />
          </label>
        )}
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button size="sm" onClick={save} disabled={busy || !changed.length}>
          Save details
        </Button>
      </div>
    </div>
  );
}
