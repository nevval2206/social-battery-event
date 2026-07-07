import { WALKING_MPS } from "@/lib/constants";
import { distanceKm } from "@/lib/geo";
import { echoLocationFor } from "@/lib/data/manualLocations";
import type { EchoEvent, EchoFriend, EchoFriendInput, EchoPlan, EchoResult, EchoScore, EventRecord, LatLon, TimeComfort, TravelFairness } from "@/types";

export function parseEchoList(value: string): string[] {
  return String(value || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function normalizeEchoFriend(raw: EchoFriendInput): EchoFriend {
  const locationLabel = String(raw.location || "Marienplatz");
  const location = echoLocationFor(locationLabel);
  return {
    name: String(raw.name || "Friend"),
    location: locationLabel,
    lat: location.lat,
    lon: location.lon,
    social_battery: Math.max(0, Math.min(100, Number(raw.social_battery ?? 50))),
    budget: Math.max(0, Number(raw.budget ?? 20)),
    interests: new Set(parseEchoList(raw.interests)),
    walking_tolerance: Math.max(5, Number(raw.walking_tolerance ?? 25)),
  };
}

function inferEchoPlanningType(raw: EventRecord): string {
  const name = String(raw.name || "").toLowerCase();
  const tags = new Set((raw.tags || []).map((tag) => String(tag).toLowerCase()));
  if (["meetup", "meeting", "spot", "bench", "area", "cafe"].some((term) => name.includes(term)) || tags.has("meeting_point")) {
    return "meeting_point";
  }
  if (["walk", "reading", "coffee", "cafe", "picnic", "yoga", "break"].some((term) => name.includes(term))) {
    return "warmup_activity";
  }
  return "main_event";
}

export function enrichEchoEvent(raw: EventRecord): EchoEvent {
  const energy = String(raw.energy || "medium").toLowerCase();
  const planningType = raw.planning_type ? String(raw.planning_type).toLowerCase() : inferEchoPlanningType(raw);
  const socialIntensity = Number(
    raw.social_intensity ?? ({ low: 22, medium: 54, high: 84 } as Record<string, number>)[energy] ?? 50,
  );
  const quietness = Number(raw.quietness ?? Math.max(0, 100 - socialIntensity));
  const energyCost = Number(
    raw.energy_cost ?? ({ low: 18, medium: 50, high: 82 } as Record<string, number>)[energy] ?? 40,
  );
  const duration = Number(
    raw.duration ??
      ({ meeting_point: 20, break_activity: 45, warmup_activity: 60, final_event: 75, main_event: 105 } as Record<string, number>)[
        planningType
      ] ??
      90,
  );
  const flexibility = Number(
    raw.flexibility ??
      ({ meeting_point: 84, break_activity: 76, warmup_activity: 70, final_event: 56, main_event: 60 } as Record<string, number>)[
        planningType
      ] ??
      60,
  );
  const weatherDependency = String(
    raw.weather_dependency || (raw.tags?.includes("indoor") ? "indoor" : raw.tags?.includes("outdoor") ? "outdoor" : "mixed"),
  ).toLowerCase();
  return {
    ...raw,
    event_id: raw.id,
    capacity_available: raw.capacity ?? true,
    group_size: raw.group ?? "small",
    energy_level: energy,
    planning_type: planningType,
    duration,
    social_intensity: socialIntensity,
    quietness,
    energy_cost: energyCost,
    weather_dependency: weatherDependency,
    flexibility,
    tags: raw.tags || [],
    lat: Number(raw.lat),
    lon: Number(raw.lon),
  };
}

export function echoTravelMinutes(a: LatLon, b: LatLon): number {
  return (distanceKm(a, b) * 1000) / WALKING_MPS / 60;
}

function echoPlanTags(sequence: EchoEvent[]): Set<string> {
  return new Set(sequence.flatMap((item) => (item.tags || []).map((tag) => String(tag).toLowerCase())));
}

export function calculateInterestHarmony(group: EchoFriend[], sequence: EchoEvent[]): number {
  const planTags = echoPlanTags(sequence);
  if (!group.length) return 0;
  const uniqueCounts = new Map<string, number>();
  group.forEach((friend) => {
    friend.interests.forEach((interest) => uniqueCounts.set(interest, (uniqueCounts.get(interest) || 0) + 1));
  });
  const minorityInterests = new Set(
    [...uniqueCounts.entries()].filter(([, count]) => count === 1).map(([interest]) => interest),
  );
  const friendMatches = group.map((friend) => {
    const matched = [...friend.interests].filter((tag) => planTags.has(tag));
    return { ratio: friend.interests.size ? matched.length / friend.interests.size : 0, matched };
  });
  const averageMatch = friendMatches.reduce((sum, item) => sum + item.ratio, 0) / Math.max(friendMatches.length, 1);
  const satisfied = friendMatches.filter((item) => item.matched.length).length / Math.max(friendMatches.length, 1);
  const minorityHits = minorityInterests.size
    ? [...minorityInterests].filter((tag) => planTags.has(tag)).length / minorityInterests.size
    : 0;
  return Math.max(0, Math.min(100, 100 * (0.55 * averageMatch + 0.25 * satisfied + 0.2 * minorityHits)));
}

export function calculateBatteryFit(group: EchoFriend[], event: EchoEvent): number {
  if (!group.length) return 0;
  const scores = group.map((friend) => {
    const preferredIntensity = Math.max(10, Math.min(95, friend.social_battery * 0.8));
    const preferredQuietness = 100 - preferredIntensity;
    const preferredEnergy = Math.max(10, Math.min(90, friend.social_battery * 0.6));
    let score =
      100 -
      (Math.abs(event.social_intensity - preferredIntensity) * 0.52 +
        Math.abs(event.quietness - preferredQuietness) * 0.24 +
        Math.abs(event.energy_cost - preferredEnergy) * 0.24);
    if (friend.social_battery < 40 && event.quietness >= 70) score += 8;
    return Math.max(0, Math.min(100, score));
  });
  return scores.reduce((sum, value) => sum + value, 0) / scores.length;
}

export function calculateTravelFairness(group: EchoFriend[], meetingPoint: LatLon): TravelFairness {
  const times = group.map((friend) => echoTravelMinutes(friend, meetingPoint));
  const average = times.reduce((sum, value) => sum + value, 0) / Math.max(times.length, 1);
  const min = times.length ? Math.min(...times) : 0;
  const max = times.length ? Math.max(...times) : 0;
  const gap = max - min;
  const score = Math.max(0, Math.min(100, 100 - gap * 4.5 - Math.max(0, average - 20) * 1.2));
  return { score, times, average, min, max, gap };
}

export function calculateBudgetFit(group: EchoFriend[], cost: number): number {
  if (!group.length) return 0;
  const margins = group.map((friend) => friend.budget - cost);
  const worst = Math.min(...margins);
  if (worst < 0) return Math.max(0, Math.min(100, 100 + worst * 12));
  const average = margins.reduce((sum, value) => sum + value, 0) / margins.length;
  return Math.max(0, Math.min(100, 68 + Math.min(32, average * 3.5)));
}

export function calculateTimeComfort(
  group: EchoFriend[],
  meetingPoint: LatLon,
  mainEvent: LatLon,
  sequence: EchoEvent[],
  travelTimes: number[],
): TimeComfort {
  const sharedTransition = echoTravelMinutes(meetingPoint, mainEvent);
  const sequenceMinutes = sequence.reduce((sum, item) => sum + Number(item.duration || 0), 0);
  const maxTravel = travelTimes.length ? Math.max(...travelTimes) : 0;
  const maxWalking = group.length ? Math.max(...group.map((friend) => friend.walking_tolerance)) : 0;
  const totalMinutes = sequenceMinutes + sharedTransition + maxTravel;
  const penalty = Math.max(0, totalMinutes - 180) * 0.9 + Math.max(0, maxTravel - maxWalking) * 2.5;
  return { score: Math.max(0, Math.min(100, 100 - penalty)), totalMinutes, sharedTransition };
}

export function calculateMeetingPointBonus(
  group: EchoFriend[],
  meetingPoint: EchoEvent,
  mainEvent: EchoEvent,
  fairness: TravelFairness,
): number {
  const centrality = 100 - Math.min(100, fairness.average * 3);
  const distanceBonus = 100 - Math.min(100, distanceKm(meetingPoint, mainEvent) * 12);
  const quality = 0.35 * meetingPoint.quietness + 0.25 * meetingPoint.flexibility + 0.2 * centrality + 0.2 * distanceBonus;
  return Math.max(0, Math.min(100, (meetingPoint.planning_type === "meeting_point" ? quality + 8 : quality) / 2));
}

export function buildEchoScore(group: EchoFriend[], plan: Omit<EchoPlan, "score">): EchoScore {
  const interestHarmony = calculateInterestHarmony(group, plan.sequence);
  const batteryFit = calculateBatteryFit(group, plan.main_event);
  const budgetFit = calculateBudgetFit(group, plan.total_cost);
  const total = Math.max(
    0,
    Math.min(
      100,
      0.3 * interestHarmony +
        0.25 * batteryFit +
        0.2 * plan.travel_fairness.score +
        0.15 * budgetFit +
        0.1 * plan.time_comfort.score +
        plan.meeting_point_bonus -
        Object.values(plan.penalties).reduce((sum, value) => sum + value, 0),
    ),
  );
  return { interestHarmony, batteryFit, budgetFit, total };
}

export function harmonyPruning(plans: EchoPlan[]): EchoPlan[] {
  return plans
    .filter(
      (current, index) =>
        !plans.some(
          (other, otherIndex) =>
            otherIndex !== index &&
            other.score.total >= current.score.total &&
            other.total_cost <= current.total_cost &&
            other.total_minutes <= current.total_minutes &&
            other.fairness_gap <= current.fairness_gap &&
            (other.score.total > current.score.total ||
              other.total_cost < current.total_cost ||
              other.total_minutes < current.total_minutes ||
              other.fairness_gap < current.fairness_gap),
        ),
    )
    .sort((a, b) => b.score.total - a.score.total || a.total_cost - b.total_cost || a.total_minutes - b.total_minutes);
}

export function generateEchoCandidatePlans(friends: EchoFriendInput[], rawEvents: EventRecord[]): EchoResult {
  const group = friends.map(normalizeEchoFriend);
  const enriched = rawEvents.map(enrichEchoEvent);
  const meetingPoints = enriched.filter((event) => event.planning_type === "meeting_point");
  const mainEvents = enriched.filter((event) => event.capacity_available && event.planning_type === "main_event");
  const plans: EchoPlan[] = [];

  meetingPoints.forEach((meetingPoint) => {
    mainEvents.forEach((mainEvent) => {
      const sequence = [meetingPoint, mainEvent];
      const travelFairness = calculateTravelFairness(group, meetingPoint);
      const totalCost = meetingPoint.cost + mainEvent.cost;
      const timeComfort = calculateTimeComfort(group, meetingPoint, mainEvent, sequence, travelFairness.times);
      const meetingPointBonus = calculateMeetingPointBonus(group, meetingPoint, mainEvent, travelFairness);
      const penalties: Record<string, number> = {};
      if (group.some((friend) => friend.budget < totalCost)) {
        penalties.over_budget = Math.max(totalCost - Math.min(...group.map((friend) => friend.budget)), 0) * 8;
      }
      if (group.some((friend, index) => travelFairness.times[index] > friend.walking_tolerance)) {
        penalties.walking_tolerance = 10;
      }
      if (mainEvent.social_intensity > 70 && group.every((friend) => friend.social_battery < 45)) penalties.too_intense = 12;
      if (mainEvent.quietness < 45 && group.every((friend) => friend.social_battery < 45)) penalties.too_loud = 10;

      const planWithoutScore: Omit<EchoPlan, "score"> = {
        meeting_point: meetingPoint,
        main_event: mainEvent,
        sequence,
        friend_travel_times: Object.fromEntries(group.map((friend, index) => [friend.name, travelFairness.times[index]])),
        average_travel_time: travelFairness.average,
        min_travel_time: travelFairness.min,
        max_travel_time: travelFairness.max,
        fairness_gap: travelFairness.gap,
        total_cost: totalCost,
        total_minutes: timeComfort.totalMinutes,
        travel_fairness: travelFairness,
        time_comfort: timeComfort,
        meeting_point_bonus: meetingPointBonus,
        penalties,
      };
      const plan: EchoPlan = { ...planWithoutScore, score: buildEchoScore(group, planWithoutScore) };
      plans.push(plan);
    });
  });

  return { group, plans: harmonyPruning(plans), best: null };
}

export function runEchoPlanner(friends: EchoFriendInput[], events: EventRecord[]): EchoResult {
  const result = generateEchoCandidatePlans(friends, events);
  return { best: result.plans[0] || null, plans: result.plans, group: result.group };
}

export function formatEchoMinutes(value: number): string {
  return `${Math.round(value)} min`;
}
