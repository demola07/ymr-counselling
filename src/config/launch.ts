/**
 * Pre-launch mode: the public site is live but nothing collects data yet.
 *
 * On the real domain, while the portal still runs on demo data
 * (VITE_API_MODE=mock), the three forms and the staff portal show an
 * "opening soon" page instead of pretending to save. Preview deployments keep
 * the full demo so the team can review it. Connecting the real API
 * (VITE_API_MODE=http) switches the domain to live automatically.
 * VITE_LAUNCH_MODE=prelaunch|live overrides all of this.
 */
import { API_MODE } from "@/data/api";

const PRODUCTION_HOSTS = ["ymrcounselling.com", "www.ymrcounselling.com"];

const override = import.meta.env.VITE_LAUNCH_MODE as "prelaunch" | "live" | undefined;

export const LAUNCH_MODE: "prelaunch" | "live" =
  override ?? (API_MODE === "mock" && PRODUCTION_HOSTS.includes(window.location.hostname) ? "prelaunch" : "live");

export const IS_PRELAUNCH = LAUNCH_MODE === "prelaunch";

/** Used in links printed on cards and in emails, so they always point at the real site. */
export const PUBLIC_SITE_URL = ((import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) || "https://www.ymrcounselling.com").replace(/\/$/, "");
