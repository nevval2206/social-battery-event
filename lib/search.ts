import type { EventRecord } from "@/types";

export function searchableText(event: EventRecord): string {
  const free = event.cost === 0 ? "free" : "paid";
  return [event.name, event.time, event.group, event.energy, event.source, free, ...event.tags]
    .join(" ")
    .toLowerCase();
}

export function filterEventsBySearch(items: EventRecord[], query: string): EventRecord[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return items;
  return items.filter((event) => {
    const haystack = searchableText(event);
    return terms.every((term) => haystack.includes(term));
  });
}

export function mergeEvents(current: EventRecord[], nextEvents: EventRecord[]): EventRecord[] {
  const byId = new Map(current.map((event) => [event.id, event]));
  nextEvents.forEach((event) => byId.set(event.id, event));
  return [...byId.values()];
}
