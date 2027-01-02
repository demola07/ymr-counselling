import { lazy, type ComponentType } from "react";

const KEY = "ymr.reloaded-for-page";

/**
 * Download the page's files again, past the browser's own copy. Around a website update a browser can
 * keep a wrong answer for a file, and an ordinary refresh would go on using it.
 * False when the site can't be reached at all, so the caller doesn't refresh into the browser's offline page.
 */
async function refreshFiles(error: unknown) {
  const failed = String(error).match(/https?:\/\/\S+?\.js/)?.[0];
  const files = [...document.querySelectorAll<HTMLLinkElement>('link[rel="modulepreload"], link[rel="stylesheet"]')].map((l) => l.href);
  const urls = [...new Set([...files, ...(failed ? [failed] : [])])].filter((u) => u.startsWith(window.location.origin));
  try {
    await Promise.all([fetch("/", { cache: "reload" }), ...urls.map((u) => fetch(u, { cache: "reload" }))]);
    return true;
  } catch {
    return false;
  }
}

/** React's lazy() for a page, but if its file won't load, refresh the page once to get the current version. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the same type React.lazy() takes
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      return await load();
    } catch (error) {
      // Once a minute at most, so a page that can't load never refreshes in a loop
      let last = Date.now();
      try {
        last = Number(sessionStorage.getItem(KEY) ?? 0);
      } catch {
        /* storage blocked: show the message instead of risking a loop */
      }
      if (Date.now() - last < 60_000 || !(await refreshFiles(error))) throw error;
      sessionStorage.setItem(KEY, String(Date.now()));
      window.location.reload();
      return new Promise<never>(() => {}); // keep the loader up until the refresh happens
    }
  });
}
