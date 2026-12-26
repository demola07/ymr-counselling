/** Domain types shared by the landing site, the portal and the API layer. */

export type Role = "user" | "admin" | "super-admin";

export type Gender = "Male" | "Female";
export type AgeGroup = "Under 18" | "18-24" | "25-30" | "31-35" | "36-45" | "46+";

/** Fields common to anyone captured on the platform (converts and counsellees). */
export interface PersonBase {
  id: string;
  edition: number; // the YMR year the record belongs to, e.g. 2025
  name: string;
  gender: Gender | null;
  email: string | null;
  phone_number: string | null;
  date_of_birth: string | null;
  age_group: AgeGroup | null;
  relationship_status: "Single" | "Married" | "Engaged" | "Widowed" | "Divorced" | null;
  country: string | null;
  state: string | null;
  address: string | null;
  nearest_bus_stop: string | null;
  is_student: boolean;
  school: string | null;
  occupation: string | null;
  denomination: string | null;
  created_at: string; // ISO
  source: "form-upload" | "web-form" | "manual" | "import";
}

export type FollowUpStatus = "new" | "contacted" | "connected" | "discipled" | "unreachable";

export interface Convert extends PersonBase {
  kind: "convert";
  online: boolean;
  availability_for_follow_up: boolean;
  follow_up_status: FollowUpStatus;
  assigned_to: string | null; // staff id
  last_contacted_at: string | null;
  notes: TimelineEntry[];
}

export type CounselleeStatus = "pending" | "assigned" | "in-session" | "follow-up" | "resolved";
export type Urgency = "low" | "medium" | "high";

export interface Counsellee extends PersonBase {
  kind: "counsellee";
  counselling_reason: string;
  topics: string[]; // AI-classified
  topic_other?: string | null; // their own words when "Other" is chosen
  urgency: Urgency; // AI triage
  preferred_mode: "In person at YMR" | "Phone call" | "WhatsApp";
  status: CounselleeStatus;
  assigned_to: string | null;
  session_at: string | null;
  counsellor_comments: string | null;
  /** The assigned counsellor's write-up after the session */
  session_report?: string | null;
  report_updated_at?: string | null;
  report_by?: string | null;
  reference: string;
  notes: TimelineEntry[];
}

export interface TimelineEntry {
  id: string;
  at: string;
  by: string; // staff name
  type: "note" | "call" | "sms" | "email" | "whatsapp" | "status" | "assignment" | "created";
  text: string;
}

export type StaffStatus = "active" | "pending" | "deactivated";

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone_number: string | null;
  gender: Gender | null;
  role: Role;
  status: StaffStatus;
  state: string | null;
  country: string | null;
  denomination: string | null;
  /** Held for people from earlier editions; the join form doesn't ask for them. */
  date_of_birth?: string | null;
  address?: string | null;
  nationality?: string | null;
  /** Null or missing: never asked. */
  attending_briefing?: boolean | null;
  years_of_experience: number;
  has_certification: boolean;
  specialties: string[];
  editions: number[]; // the YMR years they served
  will_attend: boolean;
  avatar_url: string | null;
  created_at: string;
  last_active_at: string | null;
  /** False for approved people who never set a password (live API only). */
  has_password?: boolean;
}

export type Channel = "email" | "sms" | "whatsapp";
export type BatchStatus = "queued" | "sending" | "sent" | "partial" | "failed" | "scheduled";
export type Audience = "converts" | "counsellees" | "counsellors";

export interface NotificationBatch {
  id: string;
  edition: number;
  channel: Channel;
  provider: string;
  audience: Audience;
  audience_label: string;
  subject: string | null;
  message: string;
  template_id: string | null;
  total: number;
  delivered: number;
  failed: number;
  pending: number;
  opened: number | null; // email/whatsapp read receipts
  cost_ngn: number;
  status: BatchStatus;
  created_by: string;
  created_at: string;
  scheduled_for: string | null;
  completed_at: string | null;
  failure_reasons: Record<string, number>;
}

export interface NotificationRecipient {
  id: string;
  batch_id: string;
  name: string;
  address: string; // email or phone
  status: "delivered" | "failed" | "pending" | "read";
  error: string | null;
  updated_at: string;
}

export interface MessageTemplate {
  id: string;
  name: string;
  channel: Channel;
  subject: string | null;
  body: string;
  category: "welcome" | "follow-up" | "reminder" | "event" | "devotional";
  updated_at: string;
}

export interface Edition {
  year: number;
  number: number; // 1st, 2nd ... 10th
  theme: string;
  flyer: string;
  start: string; // ISO date
  end: string;
  venue: string;
  hasData: boolean; // whether the portal holds data for this year
  accent?: string;
}

export interface ActivityEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  edition: number;
  kind: "capture" | "edit" | "notify" | "export" | "access" | "create" | "delete";
}

export interface ExportRecord {
  id: string;
  at: string;
  by: string;
  dataset: Audience | "notifications";
  editions: number[];
  format: "csv" | "xlsx" | "json";
  rows: number;
}

/** Any field a convert or counsellee record can hold. */
export type PersonFields = Partial<Omit<Convert, "kind"> & Omit<Counsellee, "kind">>;

/** Result of reading one handwritten form with the AI extractor. */
export interface ExtractedForm {
  id: string;
  fileName: string;
  previewUrl: string;
  kind: "convert" | "counsellee";
  status: "queued" | "reading" | "ready" | "approved" | "rejected" | "error";
  fields: PersonFields;
  confidence: Record<string, number>; // 0..1 per field
  duplicateOf: { id: string; name: string; reason: string } | null;
  /** Why the AI couldn't read it, when status is "error" */
  error?: string;
}

/** A Claude model the card reader can use. Prices are USD per million tokens. */
export interface CaptureModel {
  id: string;
  label: string;
  summary: string;
  input_per_mtok: number;
  output_per_mtok: number;
}

/** Portal-wide switches a super admin controls in Settings. */
/** Cards sent to the AI card reader in one edition: in total and by each person. */
export interface CaptureStats {
  cards: number;
  failed: number;
  people: { name: string; cards: number; failed: number }[];
}

export interface AppSettings {
  capture_enabled: boolean;
  capture_model: string;
  capture_models: CaptureModel[];
}

/* ---------------- Messages (email / SMS from the portal) ---------------- */
export type MsgChannel = "sms" | "email";
export type MsgGroupKind = "converts" | "counsellees" | "team";
export type MsgPersonKind = "convert" | "counsellee" | "staff";
/** Who a message reached: someone in the portal, or a number or email typed in ("other"). */
export type MsgReachKind = MsgPersonKind | "other";
export type MsgValue = string | number | boolean;

export interface MsgGroup {
  kind: MsgGroupKind;
  /** field key → accepted values (any of them); every field must match */
  filters: Record<string, MsgValue[]>;
}
/** Someone picked by name; id is the portal id (cvt_12, csl_3, stf_5). */
export interface MsgPicked {
  id: string;
  kind: MsgPersonKind;
  name: string;
}
export interface MsgAudience {
  edition: number;
  groups: MsgGroup[];
  people: MsgPicked[];
  /** Phone numbers or emails typed in, optionally with a name ("Ada Obi 0803 111 1111"). */
  typed: string[];
}
export interface MsgFieldOption {
  key: string;
  label: string;
  values: { value: MsgValue; label: string; count: number }[];
}
export interface MsgOptions {
  edition: number;
  groups: Record<MsgGroupKind, { label: string; count: number; fields: MsgFieldOption[] }>;
  channels: Record<MsgChannel, { ready: boolean; reason: string | null }>;
  balance: { balance: number; currency: string } | null;
  contact: { phones: string; email: string };
}
export interface MsgPreview {
  people: number;
  recipients: number;
  no_address: number;
  duplicates: number;
  opted_out: number;
  by_kind: Partial<Record<MsgReachKind, number>>;
  label: string;
  sample: { kind: MsgReachKind; name: string }[];
  typed: number;
  /** Typed-in entries that only work on the other channel (an email when sending an SMS) */
  typed_other_channel: number;
  typed_invalid: string[];
  typed_invalid_count: number;
  too_many: boolean;
}
export interface MsgContent {
  channel: MsgChannel;
  subject?: string;
  heading?: string;
  message: string;
}
export type MsgStatus = "sending" | "sent" | "partial" | "failed";
export interface MsgBatch {
  id: number;
  edition: number;
  channel: MsgChannel;
  subject: string | null;
  heading: string | null;
  message: string;
  audience_label: string;
  status: MsgStatus;
  total: number;
  sent: number;
  failed: number;
  pending: number;
  created_by: string;
  created_at: string;
  finished_at: string | null;
}
export interface MsgRecipient {
  id: number;
  kind: MsgReachKind;
  person_id: number | null;
  name: string | null;
  address: string;
  status: "pending" | "sent" | "failed";
  error: string | null;
  sent_at: string | null;
}
export interface MsgBatchDetail extends MsgBatch {
  recipients: MsgRecipient[];
}
