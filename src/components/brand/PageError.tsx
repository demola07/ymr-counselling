import { useEffect } from "react";
import { useRouteError } from "react-router-dom";
import { RotateCcw } from "lucide-react";
import { SITE } from "@/config/site";

/** Shown in place of the router's own error screen when a page can't load or breaks. */
export function PageError() {
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground" role="alert">
      <h1 className="font-display text-3xl font-bold">This page didn't load</h1>
      <p className="mt-3 max-w-sm text-muted-foreground">Check your internet connection, then refresh the page. If it keeps happening, email {SITE.email}.</p>
      <button onClick={() => window.location.reload()} className="btn-ember mt-7">
        <RotateCcw className="h-4 w-4" /> Refresh the page
      </button>
    </div>
  );
}
