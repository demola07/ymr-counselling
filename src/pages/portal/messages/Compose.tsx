import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Check, HeartHandshake, Info, Keyboard, Mail, MessageSquare, Plus, Search, Send, Sparkles, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/components/portal/kit";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { smsPages } from "@/config/providers";
import { useEdition } from "@/context/EditionContext";
import { api, ApiError } from "@/data/api";
import { qk, useConverts, useCounsellees, useMsgOptions, useStaff } from "@/hooks/queries";
import { fmtNaira, fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MsgAudience, MsgChannel, MsgGroup, MsgGroupKind, MsgPicked, MsgPreview, MsgReachKind, MsgValue } from "@/types";

const GROUPS: { kind: MsgGroupKind; label: string; icon: typeof Sparkles; hint: string }[] = [
  { kind: "converts", label: "Converts", icon: Sparkles, hint: "New believers" },
  { kind: "counsellees", label: "Counsellees", icon: HeartHandshake, hint: "People who asked for counselling" },
  { kind: "team", label: "Team", icon: UsersRound, hint: "Counsellors and admins" },
];
const KIND_LABEL: Record<MsgReachKind, [string, string]> = { convert: ["convert", "converts"], counsellee: ["counsellee", "counsellees"], staff: ["team member", "team members"], other: ["typed in", "typed in"] };

const STARTERS = [
  { label: "Welcome a new believer", subject: "Welcome to the family, {name}!", message: "We're so glad you gave your life to Jesus at YMR. Someone from our counselling team will reach out soon to pray with you and help you take your next steps.\n\nIf you'd like to talk sooner, call or email us." },
  { label: "Check in", subject: "How are you doing, {name}?", message: "We've been thinking about you since YMR and wanted to check in. How are you doing?\n\nIf you'd like to talk or pray with someone, we're here for you." },
  { label: "Counselling reminder", subject: "A counsellor is ready to see you", message: "A counsellor is ready to see you at the Counselling stand in the Old Auditorium. Come along whenever you're free today." },
  { label: "Team briefing", subject: "Team briefing today", message: "Quick reminder: we have a team briefing today at the Counselling stand. Please be there on time. Thank you for serving!" },
];

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return v;
}

const plural = (n: number, one: string, many: string) => `${fmtNum(n)} ${n === 1 ? one : many}`;

export function Compose({ initialPeople, onSent }: { initialPeople?: MsgPicked[]; onSent: (batchId: number) => void }) {
  const { year } = useEdition();
  const qc = useQueryClient();
  const options = useMsgOptions();
  const [groups, setGroups] = useState<MsgGroup[]>([]);
  const [people, setPeople] = useState<MsgPicked[]>(initialPeople ?? []);
  const [typedText, setTypedText] = useState("");
  const [channel, setChannel] = useState<MsgChannel>("sms");
  const [subject, setSubject] = useState("");
  const [heading, setHeading] = useState("");
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (initialPeople?.length) setPeople(initialPeople);
  }, [initialPeople]);

  const typed = useMemo(() => typedText.split(/[\n,;]+/).map((t) => t.trim()).filter(Boolean), [typedText]);
  const audience: MsgAudience = useMemo(() => ({ edition: year, groups, people, typed }), [year, groups, people, typed]);
  const key = useDebounced(JSON.stringify(audience), 350);
  const hasAudience = groups.length > 0 || people.length > 0 || typed.length > 0;
  const previewFor = (ch: MsgChannel) => ({
    queryKey: ["msg-preview", ch, key],
    queryFn: () => api.messages.preview(ch, JSON.parse(key) as MsgAudience),
    enabled: hasAudience,
    placeholderData: (prev: MsgPreview | undefined) => prev,
  });
  const smsPreview = useQuery(previewFor("sms"));
  const emailPreview = useQuery(previewFor("email"));
  const preview = hasAudience ? (channel === "sms" ? smsPreview.data : emailPreview.data) : undefined;
  const updating = key !== JSON.stringify(audience) || (channel === "sms" ? smsPreview.isFetching : emailPreview.isFetching);

  const ready = options.data?.channels[channel];
  const pages = smsPages(message.replace(/\{\s*(first_?name|name)\s*\}/gi, "Oluwaseun"));
  const tooLong = channel === "sms" && message.length > 918;
  const reach = preview?.recipients ?? 0;
  const canSend = !!ready?.ready && hasAudience && reach > 0 && !updating && message.trim().length > 0 && (channel === "sms" || subject.trim().length > 0) && !tooLong && !preview?.too_many;

  const toggleGroup = (kind: MsgGroupKind) => setGroups((gs) => (gs.some((g) => g.kind === kind) ? gs.filter((g) => g.kind !== kind) : [...gs, { kind, filters: {} }]));
  const setFilter = (kind: MsgGroupKind, field: string, values: MsgValue[] | null) =>
    setGroups((gs) =>
      gs.map((g) => {
        if (g.kind !== kind) return g;
        const filters = { ...g.filters };
        if (values === null) delete filters[field];
        else filters[field] = values;
        return { ...g, filters };
      }),
    );

  const insertName = () => {
    const el = box.current;
    const at = el?.selectionStart ?? message.length;
    const next = message.slice(0, at) + "{name}" + message.slice(el?.selectionEnd ?? at);
    setMessage(next);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + 6, at + 6);
    });
  };

  const content = () => ({ channel, message, ...(channel === "email" ? { subject, heading: heading || undefined } : {}) });
  const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Try again.");

  const send = async () => {
    setBusy(true);
    try {
      const b = await api.messages.send(content(), audience);
      toast.success(`Sending to ${plural(b.total, "person", "people")}. You can follow it under Sent.`);
      await qc.invalidateQueries({ queryKey: qk.msgBatches(year) });
      setConfirm(false);
      onSent(b.id);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const first = preview?.sample[0];
  const sampleName = first && (first.kind !== "other" || !/[@\d]/.test(first.name)) ? first.name.split(/\s+/)[0] : first ? "there" : "Ada";
  const personal = (t: string) => t.replace(/\{\s*(first_?name|name)\s*\}/gi, sampleName.charAt(0).toUpperCase() + sampleName.slice(1).toLowerCase());

  if (!options.data) return <Skeleton className="h-[480px] rounded-2xl" />;
  const opts = options.data;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-6">
        <Panel title="1. Who should get it?" description="Pick one or more groups and narrow them down if you like. You can also add people by name, or type in phone numbers and emails.">
          <div className="grid gap-3 sm:grid-cols-3">
            {GROUPS.map((g) => {
              const on = groups.some((x) => x.kind === g.kind);
              return (
                <button
                  key={g.kind}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleGroup(g.kind)}
                  className={cn("flex items-start gap-3 rounded-xl border p-3.5 text-left transition", on ? "border-ember bg-ember/10 ring-1 ring-ember/40" : "hover:border-ember/50")}
                >
                  <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", on ? "bg-ember text-ink" : "bg-muted text-muted-foreground")}>
                    {on ? <Check className="h-4 w-4" /> : <g.icon className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{g.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {fmtNum(opts.groups[g.kind].count)} · {g.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {groups.map((g) => (
            <GroupFilters key={g.kind} group={g} fields={opts.groups[g.kind].fields} total={opts.groups[g.kind].count} onChange={(f, v) => setFilter(g.kind, f, v)} />
          ))}

          <PeoplePicker people={people} onChange={setPeople} />
          <TypedIn value={typedText} onChange={setTypedText} count={typed.length} />
        </Panel>

        <Panel title="2. Send it as">
          <div className="grid gap-3 sm:grid-cols-2">
            {(["sms", "email"] as const).map((ch) => {
              const p = ch === "sms" ? smsPreview.data : emailPreview.data;
              const st = opts.channels[ch];
              const on = channel === ch;
              const Icon = ch === "sms" ? MessageSquare : Mail;
              return (
                <button
                  key={ch}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setChannel(ch)}
                  className={cn("flex items-start gap-3 rounded-xl border p-3.5 text-left transition", on ? "border-ember bg-ember/10 ring-1 ring-ember/40" : "hover:border-ember/50")}
                >
                  <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", on ? "text-ember-text" : "text-muted-foreground")} />
                  <span className="min-w-0">
                    <span className="block font-semibold">{ch === "sms" ? "SMS" : "Email"}</span>
                    <span className="block text-xs text-muted-foreground">
                      {!st.ready ? "Not set up yet" : hasAudience && p ? `Reaches ${plural(p.recipients, "person", "people")}` : ch === "sms" ? "A text to their phone" : "With the YMR header and footer"}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {!ready?.ready && ready?.reason && (
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-status-warning/40 bg-status-warning/10 p-3 text-xs">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning" /> {ready.reason}
            </p>
          )}
        </Panel>

        <Panel title="3. Write your message" description={<>Use <code className="rounded bg-muted px-1">{"{name}"}</code> and each person sees their own first name.</>}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Start from:</span>
            {STARTERS.map((s) => (
              <button
                key={s.label}
                type="button"
                className="rounded-full border px-2.5 py-1 text-xs font-semibold hover:border-ember/60"
                onClick={() => {
                  setMessage(s.message);
                  setSubject(s.subject);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {channel === "email" && (
              <>
                <label className="block text-sm font-semibold">
                  Subject
                  <Input className="mt-1.5" value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. See you at YMR tomorrow, {name}" />
                </label>
                <label className="block text-sm font-semibold">
                  Heading <span className="font-normal text-muted-foreground">(optional, shown at the top of the email)</span>
                  <Input className="mt-1.5" value={heading} maxLength={150} onChange={(e) => setHeading(e.target.value)} placeholder="Same as the subject" />
                </label>
              </>
            )}
            <div>
              <div className="flex items-end justify-between gap-2">
                <span className="text-sm font-semibold">Message</span>
                <button type="button" onClick={insertName} className="rounded-md border px-2 py-0.5 text-xs font-semibold hover:border-ember/60">
                  + Insert {"{name}"}
                </button>
              </div>
              <Textarea ref={box} className="mt-1.5 min-h-[160px]" value={message} onChange={(e) => setMessage(e.target.value)} placeholder={channel === "sms" ? "Hi {name}, …" : "Write the message. Leave a blank line between paragraphs."} />
              {channel === "sms" ? (
                <p className={cn("mt-1.5 text-xs", tooLong ? "text-status-critical" : "text-muted-foreground")}>
                  {fmtNum(message.length)} characters · {plural(pages.pages, "text", "texts")} per person
                  {pages.unicode && " · emoji or special characters make each text shorter (70 characters)"}
                  {tooLong && " · too long: keep it under 918 characters"}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-muted-foreground">"Hi {"{name}"}," at the top, the sign-off and our contact details are added for you.</p>
              )}
            </div>
          </div>
        </Panel>
      </div>

      <aside className="space-y-4 self-start xl:sticky xl:top-20">
        <Panel>
          {!hasAudience ? (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0" /> Choose who should get the message, and you'll see how many people it reaches here.
            </p>
          ) : !preview ? (
            <Skeleton className="h-28" />
          ) : (
            <div className={cn("space-y-3 transition-opacity", updating && "opacity-60")}>
              <div>
                <p className="tabular font-display text-4xl font-bold">{fmtNum(preview.recipients)}</p>
                <p className="text-sm text-muted-foreground">
                  {preview.recipients === 1 ? "person" : "people"} will get this {channel === "sms" ? "SMS" : "email"}
                </p>
              </div>
              {preview.recipients > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {(Object.entries(preview.by_kind) as [MsgPersonKind, number][]).map(([k, n]) => (
                    <span key={k} className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
                      {plural(n, ...KIND_LABEL[k])}
                    </span>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted-foreground">{preview.label}</p>
              <ul className="space-y-1 text-xs">
                {preview.no_address > 0 && <Note>{plural(preview.no_address, "person has", "people have")} no {channel === "sms" ? "usable phone number" : "email address"}</Note>}
                {preview.duplicates > 0 && <Note>{plural(preview.duplicates, "duplicate", "duplicates")} merged, so nobody gets it twice</Note>}
                {preview.typed_other_channel > 0 && (
                  <Note>
                    {plural(preview.typed_other_channel, channel === "sms" ? "typed-in email" : "typed-in number", channel === "sms" ? "typed-in emails" : "typed-in numbers")} left out of {channel === "sms" ? "an SMS" : "an email"}
                  </Note>
                )}
                {preview.typed_invalid_count > 0 && (
                  <Note warn>
                    {preview.typed_invalid_count === 1 ? "This isn't" : `${preview.typed_invalid_count} entries aren't`} a phone number or email, so {preview.typed_invalid_count === 1 ? "it's" : "they're"} skipped: {preview.typed_invalid.slice(0, 5).map((t) => `"${t}"`).join(", ")}
                    {preview.typed_invalid_count > 5 && " …"}
                  </Note>
                )}
                {preview.opted_out > 0 && <Note>{plural(preview.opted_out, "convert", "converts")} left out: they asked not to be followed up</Note>}
                {preview.too_many && <Note warn>That's more than 5,000 people. Narrow it down and send in parts.</Note>}
              </ul>
              {channel === "sms" && preview.recipients > 0 && message && (
                <p className="rounded-lg bg-muted/60 p-2.5 text-xs">
                  About <b>{fmtNum(preview.recipients * pages.pages)}</b> texts in total
                  {opts.balance && (
                    <>
                      {" "}
                      · Termii balance <b>{opts.balance.currency === "NGN" ? fmtNaira(opts.balance.balance) : `${opts.balance.balance} ${opts.balance.currency}`}</b>
                    </>
                  )}
                </p>
              )}
            </div>
          )}
        </Panel>

        <Panel title="Preview" description={preview?.sample[0] ? `As ${preview.sample[0].name} will see it` : undefined}>
          {channel === "sms" ? (
            <div className="rounded-2xl rounded-bl-sm bg-muted px-4 py-3 text-sm whitespace-pre-line">{message ? personal(message) : <span className="text-muted-foreground">Your text appears here.</span>}</div>
          ) : (
            <EmailPreview subject={personal(subject)} heading={personal(heading || subject)} name={personal("{name}")} message={personal(message)} contact={opts.contact} />
          )}
        </Panel>

        <div className="flex flex-col gap-2">
          <Button size="lg" disabled={!canSend || busy} onClick={() => setConfirm(true)}>
            <Send className="mr-2 h-4 w-4" /> {hasAudience && preview ? `Send to ${plural(reach, "person", "people")}` : "Send"}
          </Button>
        </div>
      </aside>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Send this {channel === "sms" ? "SMS" : "email"} to {plural(reach, "person", "people")}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {preview?.label}. {channel === "sms" ? `That's about ${fmtNum(reach * pages.pages)} texts. ` : ""}Once it's sent it can't be taken back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              {busy ? "Sending…" : "Send now"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Note({ children, warn }: { children: React.ReactNode; warn?: boolean }) {
  return (
    <li className={cn("flex items-start gap-1.5", warn ? "text-status-critical" : "text-muted-foreground")}>
      <Info className="mt-0.5 h-3 w-3 shrink-0" /> <span>{children}</span>
    </li>
  );
}

function GroupFilters({ group, fields, total, onChange }: { group: MsgGroup; fields: { key: string; label: string; values: { value: MsgValue; label: string; count: number }[] }[]; total: number; onChange: (field: string, values: MsgValue[] | null) => void }) {
  const active = fields.filter((f) => f.key in group.filters);
  const unused = fields.filter((f) => !(f.key in group.filters) && f.values.length > 0);
  const name = GROUPS.find((g) => g.kind === group.kind)!.label;
  return (
    <div className="mt-4 rounded-xl border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          {name} <span className="font-normal text-muted-foreground">· {active.length ? "only those who match every filter below" : `all ${fmtNum(total)}`}</span>
        </p>
        {unused.length > 0 && (
          <label className="relative inline-flex items-center">
            <Plus className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-muted-foreground" />
            <select
              aria-label={`Add a filter to ${name}`}
              className="h-8 rounded-lg border bg-background pl-7 pr-2 text-xs font-semibold"
              value=""
              onChange={(e) => e.target.value && onChange(e.target.value, [])}
            >
              <option value="">Narrow down by…</option>
              {unused.map((f) => (
                <option key={f.key} value={f.key}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {active.map((f, i) => (
        <FilterRow key={f.key} first={i === 0} field={f} selected={group.filters[f.key] ?? []} onChange={(v) => onChange(f.key, v)} onRemove={() => onChange(f.key, null)} />
      ))}
    </div>
  );
}

function FilterRow({ field, selected, first, onChange, onRemove }: { field: { key: string; label: string; values: { value: MsgValue; label: string; count: number }[] }; selected: MsgValue[]; first: boolean; onChange: (v: MsgValue[]) => void; onRemove: () => void }) {
  const [all, setAll] = useState(false);
  const shown = all ? field.values : field.values.slice(0, 10);
  const has = (v: MsgValue) => selected.some((x) => String(x) === String(v));
  return (
    <div className="mt-3 border-t pt-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {first ? "" : "and "}
          {field.label}
          <span className="ml-1 font-normal normal-case tracking-normal">{selected.length > 1 ? "(any of these)" : selected.length ? "" : "(tick one or more)"}</span>
        </p>
        <button type="button" onClick={onRemove} className="rounded p-1 text-muted-foreground hover:text-foreground" aria-label={`Remove the ${field.label} filter`}>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {shown.map((v) => (
          <button
            key={String(v.value)}
            type="button"
            aria-pressed={has(v.value)}
            onClick={() => onChange(has(v.value) ? selected.filter((x) => String(x) !== String(v.value)) : [...selected, v.value])}
            className={cn("rounded-full border px-2.5 py-1 text-xs transition", has(v.value) ? "border-ember bg-ember/15 font-semibold text-ember-text" : "hover:border-ember/50")}
          >
            {v.label} <span className="tabular text-muted-foreground">{fmtNum(v.count)}</span>
          </button>
        ))}
        {field.values.length > 10 && (
          <button type="button" onClick={() => setAll((a) => !a)} className="rounded-full px-2.5 py-1 text-xs font-semibold text-ember-text hover:underline">
            {all ? "Show fewer" : `Show all ${field.values.length}`}
          </button>
        )}
      </div>
    </div>
  );
}

function PeoplePicker({ people, onChange }: { people: MsgPicked[]; onChange: (p: MsgPicked[]) => void }) {
  const [q, setQ] = useState("");
  const converts = useConverts();
  const counsellees = useCounsellees();
  const staff = useStaff();
  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return [];
    const digits = term.replace(/\D/g, "");
    const hit = (name: string | null, phone: string | null, email: string | null) =>
      (name ?? "").toLowerCase().includes(term) || (digits.length >= 4 && (phone ?? "").replace(/\D/g, "").includes(digits)) || (email ?? "").toLowerCase().includes(term);
    const all: (MsgPicked & { sub: string })[] = [
      ...(converts.data ?? []).filter((c) => hit(c.name, c.phone_number, c.email)).map((c) => ({ id: c.id, kind: "convert" as const, name: c.name || "Unnamed", sub: "Convert" })),
      ...(counsellees.data ?? []).filter((c) => hit(c.name, c.phone_number, c.email)).map((c) => ({ id: c.id, kind: "counsellee" as const, name: c.name || "Unnamed", sub: "Counsellee" })),
      ...(staff.data ?? []).filter((s) => s.status === "active" && hit(s.name, s.phone_number, s.email)).map((s) => ({ id: s.id, kind: "staff" as const, name: s.name, sub: "Team" })),
    ];
    return all.filter((r) => !people.some((p) => p.id === r.id)).slice(0, 8);
  }, [q, converts.data, counsellees.data, staff.data, people]);

  return (
    <div className="mt-5">
      <p className="mb-1.5 text-sm font-semibold">
        Add people by name <span className="font-normal text-muted-foreground">(optional)</span>
      </p>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a name, phone number or email" />
        {results.length > 0 && (
          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border bg-popover shadow-lg">
            {results.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    onChange([...people, { id: r.id, kind: r.kind, name: r.name }]);
                    setQ("");
                  }}
                >
                  <span className="truncate font-semibold">{r.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{r.sub}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {people.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {people.map((p) => (
            <span key={p.id} className="inline-flex items-center gap-1 rounded-full border bg-background py-0.5 pl-2.5 pr-1 text-xs font-semibold">
              {p.name}
              <button type="button" aria-label={`Remove ${p.name}`} className="rounded-full p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground" onClick={() => onChange(people.filter((x) => x.id !== p.id))}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {people.length > 1 && (
            <button type="button" className="px-1 text-xs font-semibold text-muted-foreground hover:text-foreground" onClick={() => onChange([])}>
              Clear all
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function TypedIn({ value, onChange, count }: { value: string; onChange: (v: string) => void; count: number }) {
  const [open, setOpen] = useState(false);
  if (!open && !value)
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ember-text hover:underline">
        <Keyboard className="h-4 w-4" /> Type in phone numbers or emails
      </button>
    );
  return (
    <div className="mt-5">
      <div className="mb-1.5 flex items-end justify-between gap-2">
        <p className="text-sm font-semibold">
          Phone numbers or emails <span className="font-normal text-muted-foreground">(for people not in the portal)</span>
        </p>
        {count > 0 && <span className="text-xs text-muted-foreground">{plural(count, "entry", "entries")}</span>}
      </div>
      <Textarea
        autoFocus={!value}
        className="min-h-[96px] font-mono text-xs"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={"One per line, or separated by commas. Add a name if you like:\nAda Obi 0803 111 2222\n+234 809 777 5678\ntolu@example.com"}
      />
      <div className="mt-1 flex justify-between gap-2 text-xs text-muted-foreground">
        <span>Numbers get the SMS and emails get the email. Paste a list straight from a spreadsheet if you like.</span>
        {value && (
          <button
            type="button"
            className="shrink-0 font-semibold hover:text-foreground"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

function EmailPreview({ subject, heading, name, message, contact }: { subject: string; heading: string; name: string; message: string; contact: { phones: string; email: string } }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-[#f6efe6] text-[#211d1a]">
      <p className="truncate border-b border-black/10 bg-white/70 px-3 py-1.5 text-[11px]">
        <b>Subject:</b> {subject || <span className="text-black/40">No subject yet</span>}
      </p>
      <div className="m-3 overflow-hidden rounded-lg bg-white">
        <div className="bg-[#0e0b09] px-3 py-3 text-center">
          <p className="text-[11px] font-bold tracking-[0.25em] text-[#fbaa1a]">CITY TAKERS</p>
          <p className="mt-0.5 text-[8px] tracking-[0.15em] text-[#bfb3a6]">YMR COUNSELLING &amp; FOLLOW-UP</p>
        </div>
        <div className="space-y-2 px-4 py-3 text-[12px] leading-relaxed">
          <p className="text-[14px] font-bold leading-snug">{heading || "A message from YMR Counselling"}</p>
          <p>Hi {name},</p>
          <p className="whitespace-pre-line">{message || <span className="text-black/40">Your message appears here.</span>}</p>
          <p>
            With love,
            <br />
            <b>YMR Counselling &amp; Follow-up team</b>
          </p>
          <div className="rounded-md bg-[#faf6f1] p-2 text-[10.5px] text-[#4a423b]">
            <b className="text-[#b65a00]">Need to talk to someone?</b>
            <br />
            Call {contact.phones}
            <br />
            Email {contact.email}
          </div>
        </div>
      </div>
    </div>
  );
}
