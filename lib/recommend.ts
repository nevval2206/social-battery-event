import { ENERGY_SCORE } from "@/lib/constants";
import { distanceKm } from "@/lib/geo";
import { filterEventsBySearch } from "@/lib/search";
import type {
  EventIndexes,
  EventRecord,
  EventScore,
  LatLon,
  RankedEvent,
  RecommendResult,
  RejectedEvent,
  UserPreferences,
} from "@/types";

export function buildIndexes(items: EventRecord[]): EventIndexes {
  const byId = new Map<string, EventRecord>();
  const byTime = new Map<string, Set<string>>();
  const byGroup = new Map<string, Set<string>>();
  const byTag = new Map<string, Set<string>>();
  const put = (map: Map<string, Set<string>>, key: string, id: string) => {
    if (!map.has(key)) map.set(key, new Set());
    map.get(key)!.add(id);
  };
  items.forEach((event) => {
    byId.set(event.id, event);
    put(byTime, event.time, event.id);
    put(byGroup, event.group, event.id);
    event.tags.forEach((tag) => put(byTag, tag, event.id));
  });
  return { byId, byTime, byGroup, byTag };
}

export function intersection(left?: Set<string>, right?: Set<string>): Set<string> {
  const result = new Set<string>();
  if (!left || !right) return result;
  const [small, large] = left.size <= right.size ? [left, right] : [right, left];
  small.forEach((value) => {
    if (large.has(value)) result.add(value);
  });
  return result;
}

export function unionSets(sets: Array<Set<string> | undefined>): Set<string> {
  const result = new Set<string>();
  sets.forEach((set) => set?.forEach((value) => result.add(value)));
  return result;
}

export function indexedCandidates(user: UserPreferences, indexes: EventIndexes): Set<string> {
  const timeSet = indexes.byTime.get(user.time) || new Set<string>();
  const groupSet = indexes.byGroup.get(user.group) || new Set<string>();
  const interestSet = unionSets([...user.interests].map((interest) => indexes.byTag.get(interest)));
  const base = intersection(timeSet, groupSet);
  if (user.searchQuery) return base;
  return interestSet.size ? intersection(base, interestSet) : base;
}

export function reasons(user: UserPreferences, event: EventRecord, location: LatLon): string[] {
  const found: string[] = [];
  if (event.cost > user.budget) found.push("over budget");
  if (event.time !== user.time) found.push("wrong time");
  if (!event.capacity) found.push("full capacity");
  if (event.group !== user.group) found.push("group-size mismatch");
  if (distanceKm(location, event) > user.radiusKm) found.push("outside radius");
  return found;
}

export function score(
  user: UserPreferences,
  event: EventRecord,
  location: LatLon,
  feedback: Record<string, number>,
): EventScore {
  const matches = event.tags.filter((tag) => user.interests.has(tag));
  const energyDistance = Math.abs(user.battery - (ENERGY_SCORE[event.energy] ?? 55));
  const distance = distanceKm(location, event);
  const distancePoints = Math.max(0, 18 * (1 - distance / Math.max(user.radiusKm, 0.1)));
  const components = {
    interests: matches.length * 18,
    mood: event.tags.includes(user.mood) ? 16 : 0,
    energy: Math.max(0, 30 - energyDistance * 0.45),
    budget: 14 * ((user.budget - event.cost) / Math.max(user.budget, 1)),
    distance: distancePoints,
    feedback: feedback[event.id] || 0,
    lowBatteryBonus: user.battery < 45 && event.tags.includes("calm") ? 8 : 0,
  };
  const rawTotal = Object.values(components).reduce((sum, value) => sum + value, 0);
  const total = Math.max(0, Math.min(100, Math.round(rawTotal)));
  return { total, rawTotal, matches, components, distance };
}

function compareItems(a: RankedEvent, b: RankedEvent): number {
  const scoreDifference = a.scoring.total - b.scoring.total;
  if (scoreDifference !== 0) return scoreDifference;
  return b.event.name.localeCompare(a.event.name);
}

function bubbleUp(heap: RankedEvent[], index: number) {
  while (index > 0) {
    const parent = Math.floor((index - 1) / 2);
    if (compareItems(heap[parent], heap[index]) <= 0) break;
    [heap[parent], heap[index]] = [heap[index], heap[parent]];
    index = parent;
  }
}

function bubbleDown(heap: RankedEvent[], index: number) {
  for (;;) {
    const left = index * 2 + 1;
    const right = left + 1;
    let smallest = index;
    if (left < heap.length && compareItems(heap[left], heap[smallest]) < 0) smallest = left;
    if (right < heap.length && compareItems(heap[right], heap[smallest]) < 0) smallest = right;
    if (smallest === index) break;
    [heap[index], heap[smallest]] = [heap[smallest], heap[index]];
    index = smallest;
  }
}

export function pushTopK(heap: RankedEvent[], item: RankedEvent, k: number) {
  if (heap.length < k) {
    heap.push(item);
    bubbleUp(heap, heap.length - 1);
    return;
  }
  if (compareItems(item, heap[0]) <= 0) return;
  heap[0] = item;
  bubbleDown(heap, 0);
}

export function sortRecommendations(heap: RankedEvent[]): RankedEvent[] {
  return [...heap].sort(
    (a, b) => b.scoring.total - a.scoring.total || a.event.name.localeCompare(b.event.name),
  );
}

export function recommend(
  events: EventRecord[],
  user: UserPreferences,
  location: LatLon,
  feedback: Record<string, number>,
  k = 6,
): RecommendResult {
  const searchedEvents = filterEventsBySearch(events, user.searchQuery);
  const indexes = buildIndexes(searchedEvents);
  const candidateIds = indexedCandidates(user, indexes);
  const rejected: RejectedEvent[] = [];
  const heap: RankedEvent[] = [];
  let validCount = 0;

  searchedEvents.forEach((event) => {
    const why = reasons(user, event, location);
    if (why.length) rejected.push({ event, why });
  });

  candidateIds.forEach((id) => {
    const event = indexes.byId.get(id)!;
    const why = reasons(user, event, location);
    if (why.length) return;
    validCount += 1;
    pushTopK(heap, { event, scoring: score(user, event, location, feedback) }, k);
  });

  return {
    ranked: sortRecommendations(heap),
    rejected,
    validCount,
    candidateCount: candidateIds.size,
    indexes,
    events: searchedEvents,
    searchCount: searchedEvents.length,
  };
}
