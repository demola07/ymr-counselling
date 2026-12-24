/**
 * The real API (FastAPI on api.ymrcounselling.com), behind the same interface
 * as the in-browser mock in api.ts, so pages don't know which one they use.
 *
 * Ids: the API uses numbers; the portal uses prefixed strings so a record's
 * kind is always clear (cvt_12, csl_7, stf_3). This file converts both ways.
 */
import type { ActivityEvent, Convert, Counsellee, ExportRecord, ExtractedForm, MessageTemplate, NotificationBatch, Role, StaffMember, TimelineEntry, AppSettings, CaptureStats, MsgAudience, MsgBatch, MsgBatchDetail, MsgChannel, MsgContent, MsgOptions, MsgPreview } from "@/types";
import type { EditionSummary } from "./analytics";
import type { ApiShape, PublicCounsellingResult, Session } from "./api";
import { ApiError } from "./errors";
import { shrinkImage } from "@/lib/shrinkImage";

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) || "https://api.ymrcounselling.com/api").replace(/\/$/, "");
const SESSION_KEY = "ymr-session";
/** Fired when the API rejects this browser's session; AuthProvider signs out on it. */
export const SIGNED_OUT_EVENT = "ymr:signed-out";

// ---- ids --------------------------------------------------------------------
const idOut = (prefix: "cvt" | "csl" | "stf", n: number | null | undefined) => (n === null || n === undefined ? null : `${prefix}_${n}`);
const idIn = (id: string | null | undefined): number | null => {
  if (!id) return null;
  const n = Number(String(id).split("_").pop());
  return Number.isFinite(n) ? n : null;
};
const kindOf = (id: string) => (id.startsWith("csl_") ? "counsellees" : "converts");
/** Portal ids (cvt_12, stf_5) → the API's numbers; the counsellor filter uses staff ids too. */
const audienceOut = (a: MsgAudience) => ({
  edition: a.edition,
  groups: a.groups.map((g) => ({ kind: g.kind, filters: Object.fromEntries(Object.entries(g.filters).map(([k, vs]) => [k, k === "assigned" ? vs.map((v) => (v === "__none__" ? v : idIn(String(v)) ?? v)) : vs])) })),
  people: a.people.map((p) => ({ kind: p.kind, id: idIn(p.id) })),
  typed: a.typed ?? [],
});

// ---- transport ------------------------------------------------------------------
function token(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session).token : null;
  } catch {
    return null;
  }
}

function message(detail: unknown, fallback: string): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => (d as { msg?: string }).msg ?? "").filter(Boolean).join("; ") || fallback;
  return fallback;
}

async function request<T>(method: string, path: string, body?: unknown, opts: { form?: boolean; multipart?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const t = token();
  if (t) headers.Authorization = `Bearer ${t}`;
  let payload: BodyInit | undefined;
  if (opts.multipart) payload = opts.multipart;
  else if (opts.form && body) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    payload = new URLSearchParams(body as Record<string, string>).toString();
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && t && !path.startsWith("/login")) {
      // Deactivated, signed out elsewhere, role changed, or the session expired:
      // drop the session and tell the portal to close at once
      try {
        localStorage.removeItem(SESSION_KEY);
      } catch {
        /* ignore */
      }
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
    }
    throw new ApiError(message((data as { detail?: unknown }).detail, `Request failed (${res.status})`), res.status);
  }
  return data as T;
}

// ---- shapes from the API ------------------------------------------------------------
type ApiStaff = Omit<StaffMember, "id"> & { id: number; has_password?: boolean };
type ApiNote = { id: number; at: string; by: string; type: TimelineEntry["type"]; text: string };
type ApiPerson = { id: number; assigned_to: number | null; notes: ApiNote[] } & Record<string, unknown>;

const mapStaff = (s: ApiStaff): StaffMember => ({ ...s, id: idOut("stf", s.id)!, specialties: s.specialties ?? [], editions: s.editions ?? [] });
const mapNotes = (notes: ApiNote[] = []): TimelineEntry[] => notes.map((n) => ({ ...n, id: `n_${n.id}` }));
const mapConvert = (c: ApiPerson): Convert => ({ ...(c as unknown as Convert), id: idOut("cvt", c.id)!, assigned_to: idOut("stf", c.assigned_to), notes: mapNotes(c.notes) });
const mapCounsellee = (c: ApiPerson): Counsellee => ({ ...(c as unknown as Counsellee), id: idOut("csl", c.id)!, assigned_to: idOut("stf", c.assigned_to), notes: mapNotes(c.notes) });

/** Turn a portal patch into an API patch: staff ids become numbers, read-only fields are dropped. */
function patchOut<T extends Record<string, unknown>>(patch: T) {
  const { id: _id, kind: _kind, notes: _notes, created_at: _c, edition: _e, reference: _r, ...rest } = patch as Record<string, unknown>;
  if ("assigned_to" in rest) rest.assigned_to = idIn(rest.assigned_to as string | null);
  return rest;
}

const notYet = (what: string) => () => Promise.reject(new ApiError(`${what} are being connected and will be available shortly.`, 503));

// ---- the API ---------------------------------------------------------------------------
export function createHttpApi(): ApiShape {
  return {
    auth: {
      async login(email, password) {
        const r = await request<{ access_token: string; expires_at: string; user: ApiStaff }>("POST", "/login", { username: email, password }, { form: true });
        return { token: r.access_token, user: mapStaff(r.user), expiresAt: Date.parse(r.expires_at) };
      },
      async me() {
        try {
          return mapStaff(await request<ApiStaff>("GET", "/auth/me"));
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) return null;
          throw e;
        }
      },
      async signup(input) {
        const r = await request<{ status?: "pending" | "returning"; first_name?: string }>("POST", "/auth/signup", input);
        return { status: r.status === "returning" ? "returning" : "pending", first_name: r.first_name ?? input.name.trim().split(/\s+/)[0] };
      },
      async changePassword(_userId, current, next) {
        const r = await request<{ access_token: string; expires_at: string; user: ApiStaff }>("POST", "/auth/change-password", { current_password: current, new_password: next });
        // The API signs out other devices and issues a fresh token for this one
        try {
          localStorage.setItem(SESSION_KEY, JSON.stringify({ token: r.access_token, user: mapStaff(r.user), expiresAt: Date.parse(r.expires_at) }));
        } catch {
          /* ignore */
        }
      },
      async forgotPassword(email) {
        await request("POST", "/auth/forgot-password", { email });
      },
      async setupPassword(tokenValue, password) {
        // No session comes back: the person signs in with the new password next
        const r = await request<{ email?: string; user?: ApiStaff }>("POST", "/auth/setup-password", { token: tokenValue, password });
        return { email: r.email ?? r.user?.email ?? "" };
      },
    },

    converts: {
      async list(edition) {
        return (await request<ApiPerson[]>("GET", `/converts?edition=${edition}`)).map(mapConvert);
      },
      async update(ids, patch, _actor, noteText) {
        await request("PATCH", "/converts", { ids: ids.map(idIn), patch: patchOut(patch), note: noteText || undefined });
      },
      async addNote(id, _actor, type, text) {
        await request("POST", `/${kindOf(id)}/${idIn(id)}/notes`, { type, text });
      },
      async create(input) {
        return mapConvert(await request<ApiPerson>("POST", "/converts", { ...patchOut(input), edition: input.edition }));
      },
      async createMany(inputs) {
        return (await request<ApiPerson[]>("POST", "/converts/batch", inputs.map((input) => ({ ...patchOut(input), edition: input.edition })))).map(mapConvert);
      },
      async remove(ids) {
        const cv = ids.filter((i) => kindOf(i) === "converts").map(idIn);
        const cs = ids.filter((i) => kindOf(i) === "counsellees").map(idIn);
        if (cv.length) await request("POST", "/converts/delete", { ids: cv });
        if (cs.length) await request("POST", "/counsellees/delete", { ids: cs });
      },
    },

    counsellees: {
      async list(edition) {
        return (await request<ApiPerson[]>("GET", `/counsellees?edition=${edition}`)).map(mapCounsellee);
      },
      async update(ids, patch) {
        await request("PATCH", "/counsellees", { ids: ids.map(idIn), patch: patchOut(patch) });
      },
      async create(input) {
        return mapCounsellee(await request<ApiPerson>("POST", "/counsellees", { ...patchOut(input), edition: input.edition }));
      },
    },

    staff: {
      async list() {
        try {
          return (await request<ApiStaff[]>("GET", "/staff")).map(mapStaff);
        } catch (e) {
          // Counsellors can't see the team list, only names (to show who is assigned)
          if (!(e instanceof ApiError) || e.status !== 403) throw e;
          const dir = await request<{ id: number; name: string; editions: number[]; specialties: string[] }[]>("GET", "/staff-directory");
          return dir.map((d) => ({
            id: idOut("stf", d.id)!,
            name: d.name,
            email: "",
            phone_number: null,
            gender: null,
            role: "user" as Role,
            status: "active" as const,
            state: null,
            country: null,
            denomination: null,
            years_of_experience: 0,
            has_certification: false,
            specialties: d.specialties,
            editions: d.editions,
            will_attend: true,
            avatar_url: null,
            created_at: "",
            last_active_at: null,
          }));
        }
      },
      async update(id, patch) {
        const { role, status, name, phone_number, specialties, editions } = patch;
        return mapStaff(await request<ApiStaff>("PATCH", `/staff/${idIn(id)}`, { role, status, name, phone_number, specialties, editions }));
      },
      async invite(input) {
        const r = await request<{ staff: ApiStaff; setup_link: { url: string; expires_at: string } }>("POST", "/staff/invite", input);
        return { staff: mapStaff(r.staff), setupLink: r.setup_link.url };
      },
      async setupLink(id) {
        return (await request<{ url: string; expires_at: string }>("POST", `/staff/${idIn(id)}/setup-link`)).url;
      },
    },

    assistant: {
      ask: (messages) => request<{ reply: string; tools: string[] }>("POST", "/assistant/ask", { messages }),
    },

    public: {
      async counselling(input): Promise<PublicCounsellingResult> {
        return request<PublicCounsellingResult>("POST", "/public/counselling-requests", input);
      },
      async newBeliever(input) {
        return request<{ first_name: string }>("POST", "/public/new-believers", input);
      },
    },

    analytics: {
      summary: (edition) => request<EditionSummary>("GET", `/analytics/summary?edition=${edition}`),
      compare: (editions) => request<EditionSummary[]>("GET", `/analytics/compare?editions=${editions.join(",")}`),
      publicStats: () => request<{ convertsFollowedUp: number; counselled: number; counsellors: number }>("GET", "/public/stats"),
    },

    // Notifications move to Brevo in a later step; the portal hides the page until then.
    notifications: {
      batches: async () => [] as NotificationBatch[],
      summary: async () => ({ batches: 0, messages: 0, delivered: 0, failed: 0, deliveryRate: 0, cost: 0, byChannel: [], reasons: [] }),
      recipients: async () => [],
      send: notYet("Notifications"),
      retryFailed: notYet("Notifications"),
      templates: async () => [] as MessageTemplate[],
      saveTemplate: notYet("Message templates"),
    },

    messages: {
      options: (edition: number) => request<MsgOptions>("GET", `/messages/options?edition=${edition}`),
      preview: (channel: MsgChannel, audience: MsgAudience) => request<MsgPreview>("POST", "/messages/preview", { channel, audience: audienceOut(audience) }),
      send: (content: MsgContent, audience: MsgAudience) => request<MsgBatch>("POST", "/messages", { ...content, audience: audienceOut(audience) }),
      list: (edition: number) => request<MsgBatch[]>("GET", `/messages?edition=${edition}`),
      get: (id: number) => request<MsgBatchDetail>("GET", `/messages/${id}`),
      retry: (id: number) => request<MsgBatch>("POST", `/messages/${id}/retry`),
    },

    settings: {
      get: () => request<AppSettings>("GET", "/settings"),
      update: (patch, _actor) => request<AppSettings>("PATCH", "/settings", patch),
    },

    capture: {
      stats: (edition) => request<CaptureStats>("GET", `/capture/stats?edition=${edition}`),
      async extract(file, kind, edition, batch): Promise<Omit<ExtractedForm, "id" | "fileName" | "previewUrl" | "status">> {
        const form = new FormData();
        form.append("files", await shrinkImage(file));
        form.append("edition", String(edition));
        form.append("batch", batch);
        const rows = await request<Record<string, unknown>[]>("POST", "/capture/extract", undefined, { multipart: form });
        if (!rows.length) throw new ApiError("The AI couldn't read this form. Type it in instead.", 422);
        const { confidence, duplicate_of, ...fields } = rows[0] as { confidence?: Record<string, number>; duplicate_of?: ExtractedForm["duplicateOf"] } & Record<string, unknown>;
        return { kind, fields: { ...fields, edition } as ExtractedForm["fields"], confidence: confidence ?? {}, duplicateOf: duplicate_of ?? null };
      },
    },

    activity: {
      async list(limit = 30) {
        return (await request<(Omit<ActivityEvent, "id"> & { id: number })[]>("GET", `/activity?limit=${limit}`)).map((a) => ({ ...a, id: `act_${a.id}` }));
      },
    },

    exports: {
      async log(rec) {
        const r = await request<Omit<ExportRecord, "id"> & { id: number }>("POST", "/exports", { dataset: rec.dataset, editions: rec.editions, format: rec.format, rows: rec.rows });
        return { ...r, id: `exp_${r.id}` };
      },
      async list() {
        return (await request<(Omit<ExportRecord, "id"> & { id: number })[]>("GET", "/exports")).map((r) => ({ ...r, id: `exp_${r.id}` }));
      },
    },
  };
}
