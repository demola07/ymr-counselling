import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Mail, MessageSquare, RotateCcw, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/auth/AuthProvider";
import { EmptyState, Meter, Panel } from "@/components/portal/kit";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useEdition } from "@/context/EditionContext";
import { api, ApiError } from "@/data/api";
import { qk, useMsgBatch, useMsgBatches } from "@/hooks/queries";
import { fmtAgo, fmtDateTime, fmtNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MsgBatch, MsgStatus } from "@/types";

const STATUS: Record<MsgStatus, { label: string; cls: string; icon: typeof Clock }> = {
  sending: { label: "Sending", cls: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300", icon: Clock },
  sent: { label: "Sent", cls: "border-status-good/30 bg-status-good/10 text-[#006300] dark:text-status-good", icon: CheckCircle2 },
  partial: { label: "Some failed", cls: "border-status-warning/40 bg-status-warning/10 text-amber-700 dark:text-status-warning", icon: XCircle },
  failed: { label: "Failed", cls: "border-status-critical/40 bg-status-critical/10 text-status-critical", icon: XCircle },
};

function StatusPill({ status }: { status: MsgStatus }) {
  const m = STATUS[status];
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold", m.cls)}>
      <m.icon className="h-3 w-3" /> {m.label}
    </span>
  );
}

const title = (b: MsgBatch) => b.subject || b.message.split("\n")[0] || "Message";

export function History({ open, onOpen, onNew }: { open: number | null; onOpen: (id: number | null) => void; onNew?: () => void }) {
  const { year } = useEdition();
  const batches = useMsgBatches();

  if (!batches.data) return <Skeleton className="h-64 rounded-2xl" />;
  return (
    <>
      {batches.data.length === 0 ? (
        <EmptyState
          icon={Send}
          title={`Nothing sent for YMR ${year} yet`}
          body="Messages you send to converts, counsellees or the team show up here, with who got them."
          action={onNew && <Button onClick={onNew}>Write a message</Button>}
        />
      ) : (
        <Panel bodyClassName="p-0">
          <ul className="divide-y">
            {batches.data.map((b) => {
              const Icon = b.channel === "sms" ? MessageSquare : Mail;
              return (
                <li key={b.id}>
                  <button type="button" onClick={() => onOpen(b.id)} className="flex w-full items-center gap-4 px-5 py-4 text-left hover:bg-muted/40">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{title(b)}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {b.audience_label} · {b.created_by} · {fmtAgo(b.created_at)}
                      </span>
                    </span>
                    <span className="hidden w-36 shrink-0 sm:block">
                      <span className="tabular mb-1 flex justify-between text-xs">
                        <span>{fmtNum(b.sent)} sent</span>
                        <span className="text-muted-foreground">of {fmtNum(b.total)}</span>
                      </span>
                      <Meter value={b.sent} max={Math.max(1, b.total)} />
                    </span>
                    <StatusPill status={b.status} />
                  </button>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}
      <BatchSheet id={open} onClose={() => onOpen(null)} />
    </>
  );
}

function BatchSheet({ id, onClose }: { id: number | null; onClose: () => void }) {
  const { can } = useAuth();
  const { year } = useEdition();
  const qc = useQueryClient();
  const { data: b } = useMsgBatch(id);
  const [show, setShow] = useState<"all" | "failed">("all");
  const [busy, setBusy] = useState(false);
  const missed = b ? b.failed + b.pending : 0;

  const retry = async () => {
    if (!b) return;
    setBusy(true);
    try {
      await api.messages.retry(b.id);
      toast.success(`Trying again for ${fmtNum(missed)} ${missed === 1 ? "person" : "people"}`);
      await Promise.all([qc.invalidateQueries({ queryKey: qk.msgBatch(b.id) }), qc.invalidateQueries({ queryKey: qk.msgBatches(year) })]);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Couldn't try again.");
    } finally {
      setBusy(false);
    }
  };

  const rows = (b?.recipients ?? []).filter((r) => show === "all" || r.status === "failed");
  return (
    <Sheet open={id !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {!b ? (
          <Skeleton className="mt-8 h-64" />
        ) : (
          <>
            <SheetHeader>
              <SheetTitle className="pr-6">{title(b)}</SheetTitle>
              <SheetDescription>
                {b.channel === "sms" ? "SMS" : "Email"} · {b.audience_label} · sent by {b.created_by}, {fmtDateTime(b.created_at)}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[
                ["Sent", b.sent, "text-[#006300] dark:text-status-good"],
                ["Failed", b.failed, b.failed ? "text-status-critical" : ""],
                ["Waiting", b.pending, ""],
              ].map(([l, n, cls]) => (
                <div key={l as string} className="rounded-xl border p-3">
                  <p className={cn("tabular text-2xl font-bold", cls as string)}>{fmtNum(n as number)}</p>
                  <p className="text-xs text-muted-foreground">{l}</p>
                </div>
              ))}
            </div>
            {b.status === "sending" && <p className="mt-3 text-xs text-muted-foreground">Still sending. This page updates by itself.</p>}
            {can("notifications:send") && missed > 0 && b.status !== "sending" && (
              <Button className="mt-4 w-full" variant="outline" disabled={busy} onClick={retry}>
                <RotateCcw className="mr-2 h-4 w-4" /> Try again for {fmtNum(missed)} {missed === 1 ? "person" : "people"}
              </Button>
            )}

            <div className="mt-5 rounded-xl border bg-muted/30 p-4 text-sm">
              {b.channel === "email" && b.heading && <p className="mb-2 font-semibold">{b.heading}</p>}
              <p className="whitespace-pre-line">{b.message}</p>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm font-semibold">Who it went to</p>
              {b.failed > 0 && (
                <div className="flex rounded-lg border p-0.5 text-xs">
                  {(["all", "failed"] as const).map((k) => (
                    <button key={k} type="button" onClick={() => setShow(k)} className={cn("rounded-md px-2 py-1 font-semibold", show === k ? "bg-ember text-ink" : "text-muted-foreground")}>
                      {k === "all" ? "Everyone" : `Failed (${b.failed})`}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <ul className="mt-2 divide-y rounded-xl border">
              {rows.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{r.name || (r.kind === "other" ? "Typed in" : "Unnamed")}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {r.address}
                      {r.error && <span className="text-status-critical"> · {r.error}</span>}
                    </span>
                  </span>
                  <span className={cn("shrink-0 text-xs font-semibold", r.status === "sent" ? "text-[#006300] dark:text-status-good" : r.status === "failed" ? "text-status-critical" : "text-muted-foreground")}>
                    {r.status === "sent" ? "Sent" : r.status === "failed" ? "Failed" : "Waiting"}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
