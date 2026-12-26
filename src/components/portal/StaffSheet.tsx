/** A team member's full profile, read-only, in the same side panel as converts and counsellees. */
import { useLocation, useNavigate } from "react-router-dom";
import { Award, Clock, Send } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { ROLE_LABEL } from "@/auth/permissions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useEdition } from "@/context/EditionContext";
import { useConverts, useCounsellees } from "@/hooks/queries";
import { fmtAgo, fmtBirth, fmtDate, fmtDateTime, fmtNum, fmtPhone } from "@/lib/format";
import type { StaffMember } from "@/types";
import { Avatar, StatusPill } from "./kit";
import { ContactButtons, Fact, Facts, PANEL_CLS, SectionTitle } from "./PersonSheet";

const STATUS_META: Record<StaffMember["status"], { label: string; cls: string; dot: string }> = {
  active: { label: "Active", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  pending: { label: "Waiting for approval", cls: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  deactivated: { label: "Deactivated", cls: "border-zinc-500/30 bg-zinc-500/10 text-zinc-600 dark:text-zinc-400", dot: "bg-zinc-500" },
};

export function StaffSheet({ member, onClose }: { member: StaffMember | null; onClose: () => void }) {
  return (
    <Sheet open={!!member} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className={PANEL_CLS}>{member && <Profile s={member} onClose={onClose} />}</SheetContent>
    </Sheet>
  );
}

function Profile({ s, onClose }: { s: StaffMember; onClose: () => void }) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { year } = useEdition();
  const converts = useConverts();
  const counsellees = useCounsellees();
  const myConverts = (converts.data ?? []).filter((c) => c.assigned_to === s.id);
  const myCounsellees = (counsellees.data ?? []).filter((c) => c.assigned_to === s.id);
  const pending = s.status === "pending";

  return (
    <>
      <SheetHeader className="space-y-0 border-b bg-gradient-to-br from-ember/10 to-transparent p-6 text-left sm:px-8">
        <div className="flex items-start gap-4 pr-6">
          <Avatar name={s.name} className="h-14 w-14 text-base" />
          <div className="min-w-0">
            <SheetTitle className="font-display text-xl">{s.name}</SheetTitle>
            <SheetDescription className="mt-1 flex flex-wrap items-center gap-2">
              <StatusPill meta={STATUS_META[s.status]} />
              {s.has_certification && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-semibold text-ember-text">
                  <Award className="h-3 w-3" /> Certified
                </span>
              )}
              <span className="text-xs">{pending ? `Applied ${fmtAgo(s.created_at)}` : ROLE_LABEL[s.role]}</span>
            </SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-5">
          <ContactButtons phone={s.phone_number} email={s.email} />
          {can("notifications:send") && s.status === "active" && (
            <Button size="sm" onClick={() => navigate("/portal/notifications?tab=compose", { state: { people: [{ id: s.id, kind: "staff", name: s.name }] } })}>
              <Send className="mr-1.5 h-3.5 w-3.5" /> Send a message
            </Button>
          )}
        </div>
      </SheetHeader>

      <div className="space-y-8 p-6 sm:px-8">
        {pending && (
          <p className="flex items-start gap-2 rounded-xl border border-ember/30 bg-ember/5 px-4 py-3 text-sm">
            <Clock className="mt-0.5 h-4 w-4 flex-none text-ember" />
            {can("access:manage") ? (
              <span>
                Not on the team yet. Approve or decline under{" "}
                <button
                  type="button"
                  className="font-semibold text-ember-text hover:underline"
                  // On Access & roles already: just close the panel to show the buttons
                  onClick={() => (pathname === "/portal/access" ? onClose() : navigate("/portal/access"))}
                >
                  Access & roles
                </button>
                .
              </span>
            ) : (
              <span>Not on the team yet. A super admin needs to approve them.</span>
            )}
          </p>
        )}

        <section>
          <SectionTitle>Personal details</SectionTitle>
          <Facts>
            <Fact label="Phone" value={fmtPhone(s.phone_number)} />
            <Fact label="Email" value={s.email} wide />
            <Fact label="Gender" value={s.gender} />
            <Fact label="Date of birth" value={fmtBirth(s.date_of_birth)} />
            <Fact label="Nationality" value={s.nationality} />
            <Fact label="State" value={s.state} />
            <Fact label="Country" value={s.country} />
            <Fact label="Church" value={s.denomination} wide />
            <Fact label="Address" value={s.address} full />
          </Facts>
        </section>

        <section>
          <SectionTitle>Counselling experience</SectionTitle>
          <Facts>
            <Fact label="Years of experience" value={fmtNum(s.years_of_experience)} />
            <Fact label="Certified counsellor" value={s.has_certification ? "Yes" : "No"} />
            <Fact label="Attending in person" value={s.will_attend ? "Yes" : "No, serving remotely"} />
            {s.attending_briefing != null && <Fact label="Attending the briefing" value={s.attending_briefing ? "Yes" : "No"} />}
            <Fact
              label="Areas they can help with"
              full
              value={
                s.specialties.length > 0 && (
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {s.specialties.map((x) => (
                      <span key={x} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">
                        {x}
                      </span>
                    ))}
                  </span>
                )
              }
            />
          </Facts>
        </section>

        {!pending && (
          <section>
            <SectionTitle>People assigned in {year}</SectionTitle>
            <Facts>
              <Fact label="Counsellees" value={counsellees.isLoading ? "…" : fmtNum(myCounsellees.length)} />
              <Fact label="Still open" value={counsellees.isLoading ? "…" : fmtNum(myCounsellees.filter((c) => c.status !== "resolved").length)} />
              <Fact label="Converts" value={converts.isLoading ? "…" : fmtNum(myConverts.length)} />
            </Facts>
          </section>
        )}

        <section>
          <SectionTitle>Account</SectionTitle>
          <Facts>
            <Fact label={pending ? "Applied for" : "YMR editions"} value={s.editions.join(", ")} />
            <Fact label={pending ? "Applied on" : "Joined"} value={fmtDate(s.created_at)} />
            <Fact label="Last active" value={s.last_active_at ? fmtDateTime(s.last_active_at) : "Never signed in"} />
            {s.has_password === false && <Fact label="Password" value="Not set yet" />}
          </Facts>
        </section>
      </div>
    </>
  );
}
