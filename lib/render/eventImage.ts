import type { EventRecord } from "@/types";

export function escapeHtml(value: unknown): string {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const PALETTE: Record<string, [string, string]> = {
  music: ["#214b63", "#d8e8f4"],
  art: ["#783f64", "#f1d5d0"],
  food: ["#6b4a1d", "#ecd889"],
  books: ["#27634f", "#cfe8dc"],
  games: ["#245a5f", "#d8e8f4"],
  film: ["#2d2f35", "#cfd4d8"],
  party: ["#692c4d", "#f1d5d0"],
};

export function eventImage(event: EventRecord): string {
  const mainTag = event.tags.find((tag) => PALETTE[tag]) || "music";
  const [dark, light] = PALETTE[mainTag];
  const label = escapeHtml(mainTag.toUpperCase());
  const title = escapeHtml(event.name.slice(0, 26));
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stop-color="${dark}"/>
          <stop offset="1" stop-color="${light}"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#g)"/>
      <circle cx="520" cy="82" r="58" fill="#fff" opacity=".28"/>
      <path d="M0 258 C110 205 205 306 326 232 C455 153 520 251 640 192 L640 360 L0 360 Z" fill="#fff" opacity=".22"/>
      <rect x="42" y="44" width="128" height="34" rx="17" fill="#fff" opacity=".82"/>
      <text x="106" y="67" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="${dark}">${label}</text>
      <text x="42" y="292" font-family="Arial, sans-serif" font-size="34" font-weight="800" fill="#fff">${title}</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}
