/**
 * Pre-launch mode: the public site is live but nothing collects data yet.
 *
 * On the real domain the portal now uses the real API, so this is off. Set
 * VITE_LAUNCH_MODE=prelaunch to bring the "opening soon" pages back (e.g. if
 * the API has to be taken down), or VITE_API_MODE=mock on the real domain.
 */
import { API_MODE } from "@/data/api";

const PRODUCTION_HOSTS = ["ymrcounselling.com", "www.ymrcounselling.com"];

const override = import.meta.env.VITE_LAUNCH_MODE as "prelaunch" | "live" | undefined;

export const LAUNCH_MODE: "prelaunch" | "live" =
  override ?? (API_MODE === "mock" && PRODUCTION_HOSTS.includes(window.location.hostname) ? "prelaunch" : "live");

export const IS_PRELAUNCH = LAUNCH_MODE === "prelaunch";

/** Used in links printed on cards and in emails, so they always point at the real site. */
export const PUBLIC_SITE_URL = ((import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined) || "https://www.ymrcounselling.com").replace(/\/$/, "");
