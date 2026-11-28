// A web address as typed by the user ("example.com/post") turned into a safe
// http(s) link, or null if it isn't one.
export function normalizeUrl(input) {
  const text = input?.trim();
  if (!text) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

export function hostname(href) {
  return new URL(href).hostname.replace(/^www\./, "");
}
