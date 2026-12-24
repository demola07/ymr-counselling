/** Demo-mode stand-in for /api/messages: same shapes, worked out from the in-browser data. Nothing is sent. */
import type { MsgAudience, MsgBatch, MsgBatchDetail, MsgChannel, MsgContent, MsgGroupKind, MsgOptions, MsgPersonKind, MsgPreview, MsgReachKind, MsgRecipient, MsgValue } from "@/types";
import { db } from "./db";

type Row = Record<string, unknown> & { id: string; name: string; email: string | null; phone_number: string | null };

const FIELDS: Record<MsgGroupKind, [string, string][]> = {
  converts: [["follow_up_status", "Follow-up stage"], ["assigned", "Counsellor"], ["state", "State"], ["gender", "Gender"], ["age_group", "Age group"], ["is_student", "Student"], ["online", "Where they decided"], ["denomination", "Church background"], ["source", "How they came in"]],
  counsellees: [["status", "Case status"], ["urgency", "Urgency"], ["topics", "Topic"], ["assigned", "Counsellor"], ["state", "State"], ["gender", "Gender"], ["age_group", "Age group"], ["is_student", "Student"], ["preferred_mode", "Preferred contact"]],
  team: [["role", "Role"], ["state", "State"], ["gender", "Gender"]],
};
const LABELS: Record<string, Record<string, string>> = {
  follow_up_status: { new: "Not yet contacted", contacted: "Contacted", connected: "Connected to church", discipled: "Discipled", unreachable: "Unreachable" },
  status: { pending: "Pending", assigned: "Assigned", "in-session": "In session", "follow-up": "Follow-up", resolved: "Resolved" },
  urgency: { high: "High", medium: "Medium", low: "Low" },
  role: { user: "Counsellor", admin: "Admin", "super-admin": "Super admin" },
  is_student: { true: "Students", false: "Not students" },
  online: { true: "Decided online", false: "Decided onsite" },
  source: { "form-upload": "Paper card (AI)", "web-form": "Website form", manual: "Typed in", import: "Imported" },
};
const KIND: Record<MsgGroupKind, MsgPersonKind> = { converts: "convert", counsellees: "counsellee", team: "staff" };
const NONE = "__none__";

const rows = (kind: MsgGroupKind, edition: number): Row[] => {
  if (kind === "team") return db.staff.filter((s) => s.status === "active" && s.editions.includes(edition)) as unknown as Row[];
  if (kind === "converts") return db.converts.filter((c) => c.edition === edition && c.availability_for_follow_up !== false) as unknown as Row[];
  return db.counsellees.filter((c) => c.edition === edition) as unknown as Row[];
};
const get = (r: Row, key: string): unknown => (key === "assigned" ? r.assigned_to : r[key]);
const valueLabel = (key: string, v: unknown) => {
  if (v === null || v === undefined || v === NONE) return key === "assigned" ? "Not assigned" : "Not given";
  if (key === "assigned") return db.staff.find((s) => s.id === v)?.name ?? "Someone";
  return LABELS[key]?.[String(v)] ?? String(v);
};
const matches = (r: Row, key: string, values: MsgValue[]) => {
  const v = get(r, key);
  if (Array.isArray(v)) return v.length ? v.some((x) => values.includes(x)) : values.includes(NONE);
  return v === null || v === undefined || v === "" ? values.includes(NONE) : values.some((x) => String(x) === String(v));
};

/** Same rules as the server: each line (or comma-separated piece) holds an email or a phone number, and maybe a name. */
export function parseTyped(entries: string[]) {
  const people: Row[] = [];
  const bad: string[] = [];
  entries.flatMap((e) => e.split(/[\n,;]+/)).map((c) => c.trim()).filter(Boolean).forEach((c, i) => {
    const email = c.match(/[^@\s<>"',;()]+@[^@\s<>"',;()]+\.[A-Za-z]{2,}/)?.[0];
    const phone = email ? undefined : c.match(/(?:\+|00)?\d[\d\s().-]{6,}\d/)?.[0];
    const found = email ?? phone;
    if (!found || (phone && phone.replace(/\D/g, "").length < 10)) return void bad.push(c.slice(0, 80));
    const name = c.replace(found, " ").replace(/[<>"'():|-]+/g, " ").replace(/\s+/g, " ").trim();
    people.push({ id: `typed_${i}`, name, email: email?.toLowerCase() ?? null, phone_number: phone ?? null });
  });
  return { people, bad };
}

function resolve(a: MsgAudience) {
  const out = new Map<string, { kind: MsgReachKind; row: Row }>();
  for (const g of a.groups)
    for (const r of rows(g.kind, a.edition))
      if (Object.entries(g.filters).every(([k, vs]) => !vs.length || matches(r, k, vs))) out.set(r.id, { kind: KIND[g.kind], row: r });
  let optedOut = 0;
  for (const p of a.people) {
    const r = (p.kind === "convert" ? db.converts : p.kind === "counsellee" ? db.counsellees : db.staff).find((x) => x.id === p.id) as unknown as Row | undefined;
    if (!r) continue;
    if (p.kind === "convert" && r.availability_for_follow_up === false) optedOut++;
    else out.set(r.id, { kind: p.kind, row: r });
  }
  for (const r of parseTyped(a.typed ?? []).people) out.set(r.id, { kind: "other", row: r });
  return { people: [...out.values()], optedOut };
}
const addr = (r: Row, ch: MsgChannel) => (ch === "sms" ? (r.phone_number ?? "").replace(/\D/g, "").slice(-10) || null : r.email?.toLowerCase() || null);

const batches: MsgBatchDetail[] = [];

export const mockMessages = {
  async options(edition: number): Promise<MsgOptions> {
    const groups = {} as MsgOptions["groups"];
    for (const kind of Object.keys(FIELDS) as MsgGroupKind[]) {
      const rs = rows(kind, edition);
      groups[kind] = {
        label: { converts: "Converts", counsellees: "Counsellees", team: "Team" }[kind],
        count: rs.length,
        fields: FIELDS[kind].map(([key, label]) => {
          const counts = new Map<string, { value: MsgValue; count: number }>();
          for (const r of rs) {
            const raw = get(r, key);
            const vals = Array.isArray(raw) ? (raw.length ? raw : [NONE]) : [raw === null || raw === undefined || raw === "" ? NONE : raw];
            for (const v of vals as MsgValue[]) counts.set(String(v), { value: v, count: (counts.get(String(v))?.count ?? 0) + 1 });
          }
          const values = [...counts.values()].map((x) => ({ ...x, label: valueLabel(key, x.value) })).sort((x, y) => Number(x.value === NONE) - Number(y.value === NONE) || y.count - x.count);
          return { key, label, values };
        }),
      };
    }
    return { edition, groups, channels: { sms: { ready: true, reason: null }, email: { ready: true, reason: null } }, balance: { balance: 12500, currency: "NGN" }, contact: { phones: "+234 816 249 5328 or +234 705 165 3148", email: "ymrcounsellingfollowup@gmail.com" } };
  },

  async preview(channel: MsgChannel, a: MsgAudience): Promise<MsgPreview> {
    const { people, optedOut } = resolve(a);
    const seen = new Set<string>();
    let missing = 0, dupes = 0;
    const reach: typeof people = [];
    for (const p of people) {
      const x = addr(p.row, channel);
      if (!x) missing++;
      else if (seen.has(x)) dupes++;
      else {
        seen.add(x);
        reach.push(p);
      }
    }
    const by_kind: MsgPreview["by_kind"] = {};
    for (const p of reach) by_kind[p.kind] = (by_kind[p.kind] ?? 0) + 1;
    const typed = parseTyped(a.typed ?? []);
    const otherChannel = typed.people.filter((r) => !addr(r, channel)).length;
    const label = [...a.groups.map((g) => [{ converts: "Converts", counsellees: "Counsellees", team: "The team" }[g.kind], ...Object.entries(g.filters).filter(([, v]) => v.length).map(([k, v]) => v.map((x) => valueLabel(k, x)).join(", "))].join(" · ")), a.people.length ? `${a.people.length} picked` : "", typed.people.length ? `${typed.people.length} typed in` : ""].filter(Boolean).join(" + ");
    return { people: people.length, recipients: reach.length, no_address: missing - otherChannel, duplicates: dupes, opted_out: optedOut, by_kind, label: label || "Nobody", sample: reach.slice(0, 8).map((p) => ({ kind: p.kind, name: p.row.name || (addr(p.row, channel) ?? "") })), too_many: reach.length > 5000, typed: typed.people.length, typed_other_channel: otherChannel, typed_invalid: typed.bad.slice(0, 20), typed_invalid_count: typed.bad.length };
  },

  async send(c: MsgContent, a: MsgAudience): Promise<MsgBatch> {
    const p = await mockMessages.preview(c.channel, a);
    const { people } = resolve(a);
    const recipients: MsgRecipient[] = people.slice(0, p.recipients).map((x, i) => ({ id: i + 1, kind: x.kind, person_id: x.kind === "other" ? null : i + 1, name: x.row.name || null, address: addr(x.row, c.channel) ?? "", status: "sent", error: null, sent_at: new Date().toISOString() }));
    const b: MsgBatchDetail = { id: batches.length + 1, edition: a.edition, channel: c.channel, subject: c.subject ?? null, heading: c.heading ?? null, message: c.message, audience_label: p.label, status: "sent", total: recipients.length, sent: recipients.length, failed: 0, pending: 0, created_by: "Demo user", created_at: new Date().toISOString(), finished_at: new Date().toISOString(), recipients };
    batches.unshift(b);
    return b;
  },

  async list(edition: number): Promise<MsgBatch[]> {
    return batches.filter((b) => b.edition === edition).map(({ recipients: _r, ...b }) => b);
  },
  async get(id: number): Promise<MsgBatchDetail> {
    const b = batches.find((x) => x.id === id);
    if (!b) throw new Error("Message not found");
    return structuredClone(b);
  },
  async retry(id: number): Promise<MsgBatch> {
    return mockMessages.get(id);
  },
};
