import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Award, Download, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthProvider";
import { ROLE_LABEL } from "@/auth/permissions";
import { Avatar, PageHeader } from "@/components/portal/kit";
import { StaffSheet } from "@/components/portal/StaffSheet";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEdition } from "@/context/EditionContext";
import { api } from "@/data/api";
import { useConverts, useCounsellees, useStaff } from "@/hooks/queries";
import { exportRows } from "@/lib/export";
import { fmtAgo, fmtNum, fmtPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { STAFF_EXPORT_COLUMNS } from "./exportColumns";

export default function Team() {
  const { year } = useEdition();
  const { user, can } = useAuth();
  const staff = useStaff();
  const converts = useConverts();
  const counsellees = useCounsellees();
  const [q, setQ] = useState("");
  const [onlyThisYear, setOnlyThisYear] = useState(true);
  const [params, setParams] = useSearchParams();
  const tab = params.get("show") === "pending" ? "pending" : "active";
  const setParam = (key: "show" | "open", value: string | null) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    setParams(p, { replace: true });
  };
  const openId = params.get("open");
  const open = openId ? (staff.data ?? []).find((s) => s.id === openId) ?? null : null;

  const load = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of converts.data ?? []) if (c.assigned_to && (c.follow_up_status === "new" || c.follow_up_status === "contacted")) m.set(c.assigned_to, (m.get(c.assigned_to) ?? 0) + 1);
    for (const c of counsellees.data ?? []) if (c.assigned_to && c.status !== "resolved") m.set(c.assigned_to, (m.get(c.assigned_to) ?? 0) + 1);
    return m;
  }, [converts.data, counsellees.data]);

  // Applications wait for approval whichever edition is being viewed, so only the team follows the year
  const groups = {
    active: (staff.data ?? []).filter((s) => s.status === "active" && (!onlyThisYear || s.editions.includes(year))),
    pending: (staff.data ?? []).filter((s) => s.status === "pending"),
  };
  const needle = q.trim().toLowerCase();
  const list = groups[tab].filter((s) => !needle || [s.name, s.email, s.phone_number ?? "", ...s.specialties].join(" ").toLowerCase().includes(needle));
  // Newest applications first
  if (tab === "pending") list.sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <>
      <PageHeader
        eyebrow={`YMR ${year}`}
        title="Counselling team"
        description="Who's serving, what they're good at, and how full their hands are."
        actions={
          can("exports:use") && (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await exportRows(list, STAFF_EXPORT_COLUMNS, "xlsx", `ymr-${year}-counselling-${tab === "pending" ? "applicants" : "team"}`);
                await api.exports.log({ by: user!.name, dataset: "counsellors", editions: [year], format: "xlsx", rows: list.length });
                toast.success(`Exported ${fmtNum(list.length)} ${tab === "pending" ? "applicants" : "team members"}`);
              }}
            >
              <Download className="mr-1.5 h-4 w-4" /> Export
            </Button>
          )
        }
      />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ["active", "On the team"],
            ["pending", "Waiting for approval"],
          ] as const
        ).map(([k, label]) => (
          <button key={k} onClick={() => setParam("show", k === "pending" ? k : null)} aria-pressed={tab === k} className={cn("shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold", tab === k ? "border-ember bg-ember/10" : "text-muted-foreground")}>
            {label} <span className="tabular ml-1 opacity-70">{fmtNum(groups[k].length)}</span>
          </button>
        ))}
      </div>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or specialty" className="h-10 w-full rounded-lg border bg-card pl-9 pr-3 text-sm outline-none focus:border-ember/60" />
        </label>
        {tab === "active" && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" className="h-4 w-4 accent-[#f68b1e]" checked={onlyThisYear} onChange={(e) => setOnlyThisYear(e.target.checked)} />
            Only serving in {year}
          </label>
        )}
        <p className="tabular text-sm text-muted-foreground sm:ml-auto">{fmtNum(list.length)} {tab === "pending" ? "waiting" : "counsellors"}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {staff.isLoading
          ? Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)
          : list.map((s) => {
              const cases = load.get(s.id) ?? 0;
              return (
                <article key={s.id} className="panel group relative p-5 transition hover:border-ember/40">
                  <div className="flex items-start gap-3">
                    <Avatar name={s.name} className="h-12 w-12 text-sm" />
                    <div className="min-w-0 flex-1">
                      {/* The whole card opens the profile */}
                      <button type="button" onClick={() => setParam("open", s.id)} className="block max-w-full truncate text-left font-semibold after:absolute after:inset-0 after:rounded-2xl group-hover:underline">
                        {s.name}
                      </button>
                      <p className="text-xs text-muted-foreground">
                        {ROLE_LABEL[s.role]} · {s.years_of_experience}y experience
                      </p>
                    </div>
                    {s.has_certification && (
                      <span title="Certified counsellor" className="rounded-full bg-gold/15 p-1.5 text-ember-text">
                        <Award className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {s.specialties.map((sp) => (
                      <span key={sp} className="rounded-full bg-muted px-2.5 py-0.5 text-[11px]">
                        {sp}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {s.state ?? "—"}
                    </span>
                    {tab === "pending" ? (
                      <span>{fmtPhone(s.phone_number)}</span>
                    ) : (
                      <span className={cn("tabular font-semibold", cases > 25 ? "text-status-critical" : "text-foreground")}>{cases} open cases</span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      {tab === "pending" ? "For" : "Served"}: {s.editions.join(", ")}
                    </span>
                    <span>{tab === "pending" ? `Applied ${fmtAgo(s.created_at)}` : s.last_active_at ? `Active ${fmtAgo(s.last_active_at)}` : "Never signed in"}</span>
                  </div>
                </article>
              );
            })}
      </div>
      {!staff.isLoading && list.length === 0 && <p className="py-16 text-center text-sm text-muted-foreground">{tab === "pending" && !needle ? "No one is waiting for approval." : "No one matches your search."}</p>}
      <StaffSheet member={open} onClose={() => setParam("open", null)} />
    </>
  );
}
