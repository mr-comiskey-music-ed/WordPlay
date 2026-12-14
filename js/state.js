// All settings live in the page address (URL), so the teacher can share one
// link and the whole class gets the same mode, words, and prompts.
// Nothing about students is stored anywhere.

let params = new URLSearchParams(location.search);

export const state = {
  get(key, fallback = "") {
    const v = params.get(key);
    return v === null ? fallback : v;
  },
  num(key, fallback = 0) {
    const n = parseFloat(params.get(key));
    return Number.isFinite(n) ? n : fallback;
  },
  // "1" is on, "0" is off, missing means use the default
  bool(key, fallback = false) {
    const v = params.get(key);
    if (v === null) return fallback;
    return v === "1";
  },
  list(key) {
    const v = params.get(key);
    return v ? v.split(",").filter(Boolean) : [];
  },
  has(key) {
    return params.has(key);
  },
  // Change one or more settings. Empty values are removed from the link.
  set(changes, { push = false } = {}) {
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === undefined || v === "") params.delete(k);
      else if (v === true) params.set(k, "1");
      else if (v === false) params.set(k, "0");
      else params.set(k, String(v));
    }
    const qs = params.toString();
    const url = location.pathname + (qs ? "?" + qs : "");
    if (push) history.pushState(null, "", url);
    else history.replaceState(null, "", url);
  },
  // Read the address again (after the back button, for example).
  reload() {
    params = new URLSearchParams(location.search);
  },
  link() {
    return location.href;
  },
};

// Light or dark theme is remembered in this browser only (not student data).
export function getTheme() {
  try {
    return localStorage.getItem("wordplay-theme") || "dark";
  } catch {
    return "dark";
  }
}
export function saveTheme(theme) {
  try {
    localStorage.setItem("wordplay-theme", theme);
  } catch {
    /* private browsing: just don't remember it */
  }
}
