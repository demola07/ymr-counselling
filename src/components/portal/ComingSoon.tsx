import { Clock } from "lucide-react";
import { PageHeader, Panel } from "./kit";

export function ComingSoon({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <Panel>
        <div className="flex flex-col items-center py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <Clock className="h-6 w-6" />
          </span>
          <p className="mt-4 font-display text-2xl font-bold">Coming soon</p>
        </div>
      </Panel>
    </>
  );
}
