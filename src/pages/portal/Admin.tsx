/** Super-admin pages: access & roles, editions, settings; plus the activity log and profile. */
import { useEffect, useMemo, useState } from "react";
import { Check, CheckCircle2, Clock, Copy, KeyRound, Link2, Loader2, MinusCircle, Plus, ScanLine, ShieldCheck, UserPlus, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthProvider";
import { PERMISSION_MATRIX, ROLE_LABEL, ROLE_PERMISSIONS } from "@/auth/permissions";
import { DataTable, FilterSelect, type Column } from "@/components/portal/DataTable";
import { Avatar, PageHeader, Panel } from "@/components/portal/kit";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CURRENT_YEAR, EDITIONS, ordinal } from "@/config/editions";
import { EDITION_SIZES } from "@/data/mock/seed";
import { api, ApiError } from "@/data/api";
import { resetMockDb } from "@/data/mock/db";
import { qk, useActivity, useInvalidate, useSettings, useStaff } from "@/hooks/queries";
import { fmtAgo, fmtDate, fmtDateTime, fmtNum, whatsappLink } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AppSettings, CaptureModel, Role, StaffMember } from "@/types";

/* ---------------- Access & roles ---------------- */
export function Access() {
  const { user } = useAuth();
  const staff = useStaff();
  const invalidate = useInvalidate();
  const [role, setRole] = useState<Role | "all">("all");
  const [invite, setInvite] = useState(false);
  const [link, setLink] = useState<{ name: string; url: string; phone: string | null } | null>(null);
  const [form, setForm] = useState({ name: "", email: "", role: "user" as Role });

  const pending = (staff.data ?? []).filter((s) => s.status === "pending");
  const rows = (staff.data ?? []).filter((s) => s.status !== "pending" && (role === "all" || s.role === role));

  const patch = async (s: StaffMember, p: Partial<StaffMember>, msg: string) => {
    await api.staff.update(s.id, p, user!.name);
    await invalidate();
    toast.success(msg);
  };

  const columns: Column<StaffMember>[] = [
    {
      key: "name",
      header: "Member",
      sort: (s) => s.name,
      cell: (s) => (
        <div className="flex items-center gap-3">
          <Avatar name={s.name} />
          <div className="min-w-0">
            <p className="truncate font-semibold">
              {s.name} {s.id === user?.id && <span className="text-xs font-normal text-muted-foreground">(you)</span>}
            </p>
            <p className="truncate text-xs text-muted-foreground">{s.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sort: (s) => s.role,
      cell: (s) => (
        <select
          value={s.role}
          disabled={s.id === user?.id}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => patch(s, { role: e.target.value as Role }, `${s.name} is now ${ROLE_LABEL[e.target.value as Role]}`)}
          className="h-8 rounded-lg border bg-background px-2 text-xs font-semibold disabled:opacity-60"
          aria-label={`Role for ${s.name}`}
        >
          {(["user", "admin", "super-admin"] as Role[]).map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "status",
      header: "Status",
      sort: (s) => s.status,
      cell: (s) => (
        <span className={cn("inline-flex items-center gap-1 text-xs font-semibold", s.status === "active" ? "text-[#006300] dark:text-status-good" : "text-muted-foreground")}>
          {s.status === "active" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <MinusCircle className="h-3.5 w-3.5" />} {s.status}
        </span>
      ),
    },
    { key: "last", header: "Last active", hide: "md", sort: (s) => s.last_active_at, cell: (s) => <span className="text-muted-foreground">{fmtAgo(s.last_active_at)}</span> },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (s) =>
        s.id !== user?.id && (
          <span className="inline-flex gap-1">
            {s.status === "active" && s.has_password === false && (
              <Button
                size="sm"
                variant="outline"
                title="They were approved but never set a password"
                onClick={async () => {
                  try {
                    setLink({ name: s.name, url: await api.staff.setupLink(s.id), phone: s.phone_number });
                  } catch (e) {
                    toast.error(e instanceof ApiError ? e.message : "Couldn't create a link");
                  }
                }}
              >
                <Link2 className="mr-1 h-3.5 w-3.5" /> Setup link
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => patch(s, { status: s.status === "active" ? "deactivated" : "active" }, s.status === "active" ? `Deactivated ${s.name}` : `Reactivated ${s.name}`)}>
              {s.status === "active" ? "Deactivate" : "Reactivate"}
            </Button>
          </span>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Access & roles"
        description="Approve new team members and decide what each person can see and do."
        actions={
          <Button size="sm" onClick={() => setInvite(true)}>
            <UserPlus className="mr-1.5 h-4 w-4" /> Invite member
          </Button>
        }
      />

      {pending.length > 0 && (
        <Panel className="mb-6 border-ember/40" title={<span className="flex items-center gap-2"><Clock className="h-4 w-4 text-ember" /> {pending.length} waiting for approval</span>} bodyClassName="p-0">
          <ul className="divide-y">
            {pending.map((s) => (
              <li key={s.id} className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-3">
                  <Avatar name={s.name} />
                  <div className="min-w-0">
                    <p className="font-semibold">{s.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {s.email} · {s.specialties.join(", ") || "No specialties listed"} · applied {fmtAgo(s.created_at)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => patch(s, { status: "deactivated" }, `Declined ${s.name}`)}>
                    <X className="mr-1 h-3.5 w-3.5" /> Decline
                  </Button>
                  <Button size="sm" onClick={() => patch(s, { status: "active" }, `Approved ${s.name} as Counsellor`)}>
                    <Check className="mr-1 h-3.5 w-3.5" /> Approve
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <div className="grid gap-6 2xl:grid-cols-[1fr_420px]">
        <DataTable
          rows={rows}
          columns={columns}
          loading={staff.isLoading}
          search={(s, q) => s.name.toLowerCase().includes(q) || s.email.includes(q)}
          searchPlaceholder="Search team"
          initialSort={{ key: "role", dir: "asc" }}
          toolbar={<FilterSelect label="Role" value={role} onChange={setRole} options={(["user", "admin", "super-admin"] as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))} />}
        />
        <Panel title="What each role can do" actions={<ShieldCheck className="h-4 w-4 text-muted-foreground" />} bodyClassName="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs text-muted-foreground">
                <th className="px-4 py-2.5 text-left font-semibold">Permission</th>
                {(["user", "admin", "super-admin"] as Role[]).map((r) => (
                  <th key={r} className="px-2 py-2.5 text-center font-semibold">
                    {ROLE_LABEL[r].replace("Super admin", "Super")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MATRIX.map((p) => (
                <tr key={p.perm} className="border-b last:border-0">
                  <td className="px-4 py-2">{p.label}</td>
                  {(["user", "admin", "super-admin"] as Role[]).map((r) => (
                    <td key={r} className="px-2 py-2 text-center">
                      {ROLE_PERMISSIONS[r].has(p.perm) ? <Check className="mx-auto h-4 w-4 text-[#006300] dark:text-status-good" aria-label="Allowed" /> : <span className="text-muted-foreground/40" aria-label="Not allowed">—</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <Dialog open={invite} onOpenChange={setInvite}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite a team member</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input className="h-10 w-full rounded-lg border bg-background px-3 text-sm" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="h-10 w-full rounded-lg border bg-background px-3 text-sm" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <select className="h-10 w-full rounded-lg border bg-background px-3 text-sm" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
              {(["user", "admin", "super-admin"] as Role[]).map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL[r]}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">You'll get a one-time link (valid 3 days) to send them, so they can choose their password.</p>
          </div>
          <DialogFooter>
            <Button
              disabled={!form.name || !/@/.test(form.email)}
              onClick={async () => {
                try {
                  const r = await api.staff.invite(form, user!.name);
                  await invalidate();
                  setInvite(false);
                  if (r.setupLink) setLink({ name: form.name, url: r.setupLink, phone: null });
                  else toast.success(`Invited ${form.name}`);
                  setForm({ name: "", email: "", role: "user" });
                } catch (e) {
                  toast.error(e instanceof ApiError ? e.message : "Couldn't invite them");
                }
              }}
            >
              Send invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!link} onOpenChange={(o) => !o && setLink(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Setup link for {link?.name}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Send this to them privately. It works once and expires in 3 days; it lets them choose a password and sign straight in.</p>
          <div className="flex gap-2">
            <input readOnly value={link?.url ?? ""} className="h-10 min-w-0 flex-1 rounded-lg border bg-muted px-3 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} aria-label="Setup link" />
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link?.url ?? "");
                  toast.success("Link copied");
                } catch {
                  toast.error("Couldn't copy: select the link and copy it");
                }
              }}
            >
              <Copy className="mr-1.5 h-4 w-4" /> Copy
            </Button>
          </div>
          {link?.phone && (
            <a
              className="text-sm font-semibold text-ember-text hover:underline"
              href={`${whatsappLink(link.phone)}?text=${encodeURIComponent(`Hi ${link.name.split(" ")[0]}, here's your link to set up your YMR Counselling portal password: ${link.url}`)}`}
              target="_blank"
              rel="noreferrer"
            >
              Send it on WhatsApp →
            </a>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ---------------- Editions ---------------- */
export function Editions() {
  const [open, setOpen] = useState(false);
  const next = CURRENT_YEAR + 1;
  return (
    <>
      <PageHeader
        title="Editions"
        description="Every YMR is its own edition. Records are stored per edition, so year-on-year comparisons just work."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Prepare YMR {next}
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[...EDITIONS].reverse().map((e) => (
          <article key={e.year} className={cn("panel overflow-hidden", e.year === CURRENT_YEAR && "border-ember/50")}>
            <div className="flex gap-4 p-4">
              <img src={e.flyer} alt="" className="h-24 w-20 shrink-0 rounded-lg object-cover" />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">{ordinal(e.number)} edition</p>
                <p className="font-display text-xl font-bold">{e.year}</p>
                <p className="truncate font-semibold">{e.theme}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {fmtDate(e.start, "d MMM")} – {fmtDate(e.end, "d MMM")}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t px-4 py-2.5 text-xs">
              {e.hasData ? (
                <span className="tabular text-muted-foreground">
                  {fmtNum(EDITION_SIZES[e.year]?.converts ?? 0)} converts · {fmtNum(EDITION_SIZES[e.year]?.counsellees ?? 0)} counsellees (seed)
                </span>
              ) : (
                <span className="text-muted-foreground">No portal data — before the platform</span>
              )}
              {e.year === CURRENT_YEAR && <span className="rounded bg-ember/15 px-1.5 py-0.5 font-bold uppercase text-ember-text">Current</span>}
            </div>
          </article>
        ))}
      </div>
      <Panel className="mt-6" title="Mock data" description="Clear everything you've changed in this browser and reload the seed data.">
        <Button
          variant="outline"
          onClick={() => {
            resetMockDb();
            window.location.reload();
          }}
        >
          Reset mock database
        </Button>
      </Panel>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Prepare YMR {next}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <input className="h-10 w-full rounded-lg border bg-background px-3" placeholder="Theme, e.g. announced in the new year" />
            <div className="grid grid-cols-2 gap-2">
              <input className="h-10 rounded-lg border bg-background px-3" type="date" defaultValue={`${next}-12-26`} aria-label="Start date" />
              <input className="h-10 rounded-lg border bg-background px-3" type="date" defaultValue={`${next}-12-30`} aria-label="End date" />
            </div>
            <p className="text-xs text-muted-foreground">Creating an edition is saved by the API (POST /api/editions). In mock mode this is a preview of the flow.</p>
          </div>
          <DialogFooter>
            <Button
              onClick={() => {
                toast.info("Editions are created through the API once the backend is connected.");
                setOpen(false);
              }}
            >
              Create edition
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ---------------- Activity ---------------- */
export function ActivityLog() {
  const { data = [], isLoading } = useActivity();
  const [kind, setKind] = useState<string | "all">("all");
  const rows = useMemo(() => data.filter((a) => kind === "all" || a.kind === kind), [data, kind]);
  return (
    <>
      <PageHeader title="Activity log" description="An audit trail of captures, edits, sends, exports and access changes." />
      <DataTable
        rows={rows}
        loading={isLoading}
        search={(a, q) => `${a.actor} ${a.action} ${a.target}`.toLowerCase().includes(q)}
        toolbar={<FilterSelect label="Type" value={kind} onChange={setKind} options={["capture", "edit", "create", "notify", "export", "access", "delete"].map((k) => ({ value: k, label: k }))} />}
        columns={[
          { key: "who", header: "Who", cell: (a) => <span className="flex items-center gap-2"><Avatar name={a.actor} className="h-7 w-7 text-[10px]" /> <span className="font-medium">{a.actor}</span></span> },
          { key: "what", header: "What", cell: (a) => <span><span className="text-muted-foreground">{a.action}</span> {a.target}</span> },
          { key: "kind", header: "Type", hide: "md", cell: (a) => <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] capitalize">{a.kind}</span> },
          { key: "at", header: "When", sort: (a) => a.at, cell: (a) => <span className="whitespace-nowrap text-muted-foreground" title={fmtDateTime(a.at)}>{fmtAgo(a.at)}</span> },
        ]}
        initialSort={{ key: "at", dir: "desc" }}
      />
    </>
  );
}

/* ---------------- Settings ---------------- */
// Tokens to read one card: a 1600 px phone photo plus instructions in, the fields out (a live test card used 1,720 in / 160 out)
const CARD_TOKENS = { input: 3200, output: 400 };
const per100Cards = (m: CaptureModel) => (100 * (CARD_TOKENS.input * m.input_per_mtok + CARD_TOKENS.output * m.output_per_mtok)) / 1e6;
const usd = (n: number) => `$${n.toFixed(2)}`;

type SettingsDraft = Pick<AppSettings, "capture_enabled" | "capture_model">;

export function Settings() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useSettings();
  // Changes stay a draft on this page until Save; nothing reaches the API before then
  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const saved: SettingsDraft | null = data ? { capture_enabled: data.capture_enabled, capture_model: data.capture_model } : null;
  const form = draft ?? saved;
  const changes: Partial<SettingsDraft> = {};
  if (form && saved) {
    if (form.capture_enabled !== saved.capture_enabled) changes.capture_enabled = form.capture_enabled;
    if (form.capture_model !== saved.capture_model) changes.capture_model = form.capture_model;
  }
  const dirty = Object.keys(changes).length > 0;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const edit = (patch: Partial<SettingsDraft>) => form && setDraft({ ...form, ...patch });

  const save = async () => {
    setSaving(true);
    try {
      qc.setQueryData(qk.settings, await api.settings.update(changes, user!.name));
      setDraft(null);
      void qc.invalidateQueries({ queryKey: qk.activity });
      toast.success("Settings saved");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Settings" description="Portal-wide switches. Only super admins can change these. Nothing changes until you save, and every saved change is recorded in the activity log." />
      {isLoading || !data || !form || !saved ? (
        <div className="panel h-40 animate-pulse" />
      ) : (
        <div className="grid max-w-3xl gap-5">
          <Panel title="AI data capture" description="The AI Capture page, where the team photographs paper cards and Claude reads them.">
            <div className="flex items-start gap-4">
              <span className={cn("mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", form.capture_enabled ? "bg-ember/15 text-ember" : "bg-muted text-muted-foreground")}>
                <ScanLine className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-semibold">
                    AI data capture {"capture_enabled" in changes ? "will be" : "is"}{" "}
                    {form.capture_enabled ? <span className="text-status-good">on</span> : <span className="text-status-critical">off</span>}
                  </p>
                  <Switch checked={form.capture_enabled} disabled={saving} aria-label="AI data capture" onCheckedChange={(on) => edit({ capture_enabled: on })} />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {form.capture_enabled
                    ? "Anyone on the team can upload card photos for Claude to read, and save them to the database."
                    : "No one can upload cards or save from the AI Capture page until you turn it back on."}{" "}
                  Records already saved, and the forms on the website, aren't affected.
                </p>
              </div>
            </div>
          </Panel>

          <Panel title="Card-reader model" description="Which Claude model reads the cards. A cheaper model keeps costs down; a stronger one copes better with messy handwriting.">
            <div role="radiogroup" aria-label="Card-reader model" className="grid gap-2">
              {data.capture_models.map((m, i) => {
                const on = m.id === form.capture_model;
                return (
                  <button
                    key={m.id}
                    role="radio"
                    aria-checked={on}
                    disabled={saving}
                    onClick={() => edit({ capture_model: m.id })}
                    className={cn("flex items-start gap-3 rounded-xl border p-3.5 text-left transition", on ? "border-ember bg-ember/10 ring-1 ring-ember/40" : "hover:border-ember/50")}
                  >
                    <span className={cn("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2", on ? "border-ember" : "border-muted-foreground/40")}>
                      {on && <span className="h-2 w-2 rounded-full bg-ember" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2 font-semibold">
                        {m.label}
                        {i === 0 && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Default</span>}
                        {m.id === saved.capture_model && m.id !== form.capture_model && <span className="text-[11px] font-normal text-muted-foreground">in use until you save</span>}
                      </span>
                      <span className="mt-0.5 block text-sm text-muted-foreground">{m.summary}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-semibold tabular">≈ {usd(per100Cards(m))}</span>
                      <span className="block text-[11px] text-muted-foreground">per 100 cards</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Estimates assume one phone photo per card. The real cost depends on the photo and the handwriting, and is billed to the Anthropic account that owns the API key.
            </p>
          </Panel>

          <div className={cn("sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border bg-background/95 px-4 py-3 backdrop-blur", dirty && "border-ember/60")}>
            <p className="text-sm text-muted-foreground">{dirty ? "You have unsaved changes." : "All changes saved."}</p>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" disabled={!dirty || saving} onClick={() => setDraft(null)}>
                Discard
              </Button>
              <Button size="sm" disabled={!dirty || saving} onClick={save}>
                {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Check className="mr-1.5 h-4 w-4" />}
                Save changes
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- Profile ---------------- */
export function Profile() {
  const { user } = useAuth();
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [err, setErr] = useState<string | null>(null);
  if (!user) return null;
  return (
    <>
      <PageHeader title="Your profile" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Details">
          <div className="flex items-center gap-4">
            <Avatar name={user.name} className="h-16 w-16 text-lg" />
            <div>
              <p className="font-display text-xl font-bold">{user.name}</p>
              <p className="text-sm text-muted-foreground">
                {user.email} · {ROLE_LABEL[user.role]}
              </p>
            </div>
          </div>
          <dl className="mt-6 divide-y text-sm">
            {[
              ["Phone", user.phone_number ?? "—"],
              ["State", user.state ?? "—"],
              ["Editions served", user.editions.join(", ")],
              ["Specialties", user.specialties.join(", ") || "—"],
              ["Member since", fmtDate(user.created_at)],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><KeyRound className="h-4 w-4" /> Change password</span>}>
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setErr(null);
              if (pw.next.length < 8) return setErr("Use at least 8 characters.");
              if (pw.next !== pw.confirm) return setErr("New passwords don't match.");
              try {
                await api.auth.changePassword(user.id, pw.current, pw.next);
                toast.success("Password updated");
                setPw({ current: "", next: "", confirm: "" });
              } catch (e2) {
                setErr(e2 instanceof ApiError ? e2.message : "Couldn't update password");
              }
            }}
          >
            {(
              [
                ["current", "Current password", "current-password"],
                ["next", "New password", "new-password"],
                ["confirm", "Confirm new password", "new-password"],
              ] as const
            ).map(([k, l, ac]) => (
              <label key={k} className="block space-y-1.5 text-sm">
                <span className="text-muted-foreground">{l}</span>
                <input type="password" autoComplete={ac} value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} className="h-10 w-full rounded-lg border bg-background px-3" />
              </label>
            ))}
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button type="submit">Update password</Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
