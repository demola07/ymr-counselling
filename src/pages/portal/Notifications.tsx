import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Send } from "lucide-react";
import { useAuth } from "@/auth/AuthProvider";
import { PageHeader } from "@/components/portal/kit";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { MsgPicked } from "@/types";
import { Compose } from "./messages/Compose";
import { History } from "./messages/History";

/** Email and SMS to converts, counsellees and the team. Super admins send; admins can see what was sent. */
export default function Notifications() {
  const { can } = useAuth();
  const sender = can("notifications:send");
  const [params, setParams] = useSearchParams();
  const loc = useLocation() as { state?: { people?: MsgPicked[] } };
  const navigate = useNavigate();
  const tab = sender ? (params.get("tab") ?? "compose") : "history";
  const [open, setOpen] = useState<number | null>(null);
  // People picked on the Converts or Counsellees page ("Message selected")
  const [picked] = useState<MsgPicked[] | undefined>(() => loc.state?.people);
  useEffect(() => {
    if (loc.state?.people) navigate(".", { replace: true, state: null });
  }, [loc.state, navigate]);

  const setTab = (t: string) => setParams({ tab: t }, { replace: true });

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Send an email or SMS to converts, counsellees or the team: everyone, a filtered group, or people you pick."
        actions={
          !sender && (
            <span className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" /> Only super admins can send
            </span>
          )
        }
      />
      <Tabs value={tab} onValueChange={setTab}>
        {sender && (
          <TabsList className="mb-6">
            <TabsTrigger value="compose">
              <Send className="mr-1.5 h-3.5 w-3.5" /> New message
            </TabsTrigger>
            <TabsTrigger value="history">Sent</TabsTrigger>
          </TabsList>
        )}
        {sender && (
          <TabsContent value="compose">
            <Compose
              initialPeople={picked}
              onSent={(id) => {
                setTab("history");
                setOpen(id);
              }}
            />
          </TabsContent>
        )}
        <TabsContent value="history">
          <History open={open} onOpen={setOpen} onNew={sender ? () => setTab("compose") : undefined} />
        </TabsContent>
      </Tabs>
    </>
  );
}
