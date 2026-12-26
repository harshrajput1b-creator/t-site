export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(iso),
  );

/** Accepts a bare video ID or any common YouTube link. */
export function youtubeId(input: string): string | null {
  const value = input.trim();
  const valid = (id?: string | null) => (id && /^[\w-]{11}$/.test(id) ? id : null);
  if (valid(value)) return value;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    const host = url.hostname.replace(/^(www\.|m\.)/, "");
    if (host === "youtu.be") return valid(url.pathname.split("/")[1]);
    if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null;
    if (url.pathname === "/watch") return valid(url.searchParams.get("v"));
    const [, kind, id] = url.pathname.split("/");
    return ["shorts", "embed", "live"].includes(kind) ? valid(id) : null;
  } catch {
    return null;
  }
}
