from __future__ import annotations

from dataclasses import dataclass, field
from math import asin, cos, radians, sin, sqrt
from typing import Iterable


WALKING_MPS = 1.4

DEFAULT_LOCATIONS: dict[str, tuple[float, float]] = {
    "marienplatz": (48.1372, 11.5755),
    "schwabing": (48.1620, 11.5868),
    "gasteig": (48.1310, 11.5914),
    "olympiapark": (48.1755, 11.5518),
    "nymphenburg": (48.1583, 11.5033),
    "maxvorstadt": (48.1511, 11.5678),
    "haidhausen": (48.1307, 11.5984),
    "westpark": (48.1223, 11.5287),
    "glockenbach": (48.1281, 11.5737),
    "english garden": (48.1519, 11.5921),
    "englishgarden": (48.1519, 11.5921),
    "sendlinger tor": (48.1333, 11.5667),
    "sendlingertor": (48.1333, 11.5667),
    "odeonsplatz": (48.1428, 11.5772),
    "gaertnerplatz": (48.1318, 11.5754),
    "gärtnerplatz": (48.1318, 11.5754),
    "hofgarten": (48.1433, 11.5790),
}


def clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def _tagset(values: Iterable[str] | None) -> frozenset[str]:
    return frozenset(str(value).strip().lower() for value in values or [] if str(value).strip())


def _distance_km(a: object, b: object) -> float:
    lat1 = radians(float(getattr(a, "lat")))
    lon1 = radians(float(getattr(a, "lon")))
    lat2 = radians(float(getattr(b, "lat")))
    lon2 = radians(float(getattr(b, "lon")))
    dlat = lat2 - lat1
    dlon = lon2 - lon1
    h = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    return 2 * 6371.0 * asin(sqrt(h))


def _travel_minutes(a: object, b: object, walking_mps: float = WALKING_MPS) -> float:
    return _distance_km(a, b) * 1000 / walking_mps / 60


@dataclass(frozen=True)
class PlaceProfile:
    event_id: str
    name: str
    cost: int
    time: str
    capacity_available: bool
    group_size: str
    tags: frozenset[str]
    energy_level: str
    lat: float
    lon: float
    duration: int
    social_intensity: int
    quietness: int
    energy_cost: int
    planning_type: str
    weather_dependency: str
    flexibility: int
    source: str = "imported"


@dataclass(frozen=True)
class EnrichedEvent(PlaceProfile):
    pass


@dataclass(frozen=True)
class MeetingPoint(PlaceProfile):
    pass


@dataclass(frozen=True)
class FriendProfile:
    name: str
    location: str
    lat: float
    lon: float
    social_battery: int
    budget: int
    interests: frozenset[str]
    walking_tolerance: int


@dataclass(frozen=True)
class GroupProfile:
    friends: tuple[FriendProfile, ...]
    interests: frozenset[str]
    min_budget: int
    avg_battery: float
    total_friends: int


@dataclass(frozen=True)
class EchoScoreBreakdown:
    interest_harmony: float
    battery_fit: float
    travel_fairness: float
    budget_fit: float
    time_comfort: float
    meeting_point_bonus: float
    penalties: dict[str, float] = field(default_factory=dict)
    total: float = 0.0


@dataclass(frozen=True)
class EchoPlan:
    meeting_point: MeetingPoint
    main_event: EnrichedEvent
    sequence: tuple[PlaceProfile, ...]
    friend_travel_times: dict[str, float]
    average_travel_time: float
    min_travel_time: float
    max_travel_time: float
    fairness_gap: float
    total_cost: int
    total_minutes: float
    score: EchoScoreBreakdown


@dataclass(frozen=True)
class EchoResult:
    best_plan: EchoPlan | None
    plans: tuple[EchoPlan, ...]
    group: GroupProfile


def _default_duration(energy_level: str, planning_type: str) -> int:
    if planning_type == "meeting_point":
        return 20
    if planning_type == "break_activity":
        return 45
    if planning_type == "warmup_activity":
        return 60
    if planning_type == "final_event":
        return 75
    return {"low": 75, "medium": 105, "high": 135}.get(energy_level, 90)


def _default_intensity(energy_level: str) -> int:
    return {"low": 22, "medium": 54, "high": 84}.get(energy_level, 50)


def _default_quietness(social_intensity: int) -> int:
    return int(clamp(100 - social_intensity))


def _default_energy_cost(energy_level: str) -> int:
    return {"low": 18, "medium": 50, "high": 82}.get(energy_level, 40)


def _default_flexibility(planning_type: str, quietness: int) -> int:
    base = {"meeting_point": 85, "break_activity": 78, "warmup_activity": 72, "final_event": 55}.get(planning_type, 60)
    return int(clamp((base + quietness) / 2))


def _default_planning_type(raw: dict) -> str:
    if raw.get("planning_type"):
        return str(raw["planning_type"]).strip().lower()
    name = str(raw.get("name", "")).lower()
    tags = _tagset(raw.get("tags"))
    if {"meetup", "meeting", "spot", "bench", "area", "coffee"} & set(name.split()) or "meeting_point" in tags:
        return "meeting_point"
    if any(token in name for token in ("reading", "walk", "coffee", "cafe", "break", "picnic", "yoga")):
        return "warmup_activity"
    return "main_event"


def _default_weather(raw: dict) -> str:
    weather = raw.get("weather_dependency")
    if weather:
        return str(weather).strip().lower()
    tags = _tagset(raw.get("tags"))
    if "indoor" in tags:
        return "indoor"
    if "outdoor" in tags:
        return "outdoor"
    return "mixed"


def normalize_enriched_event(raw: dict) -> EnrichedEvent | MeetingPoint:
    energy_level = str(raw.get("energy", raw.get("energy_level", "medium"))).strip().lower()
    planning_type = _default_planning_type(raw)
    social_intensity = int(raw.get("social_intensity", _default_intensity(energy_level)))
    quietness = int(raw.get("quietness", _default_quietness(social_intensity)))
    energy_cost = int(raw.get("energy_cost", _default_energy_cost(energy_level)))
    duration = int(raw.get("duration", _default_duration(energy_level, planning_type)))
    flexibility = int(raw.get("flexibility", _default_flexibility(planning_type, quietness)))
    cls = MeetingPoint if planning_type == "meeting_point" else EnrichedEvent
    return cls(
        event_id=str(raw.get("id", raw.get("event_id"))),
        name=str(raw["name"]),
        cost=int(raw.get("cost", 0)),
        time=str(raw.get("time", "evening")).strip().lower(),
        capacity_available=bool(raw.get("capacity", raw.get("capacity_available", True))),
        group_size=str(raw.get("group", raw.get("group_size", "small"))).strip().lower(),
        tags=_tagset(raw.get("tags")),
        energy_level=energy_level,
        lat=float(raw["lat"]),
        lon=float(raw["lon"]),
        duration=duration,
        social_intensity=social_intensity,
        quietness=quietness,
        energy_cost=energy_cost,
        planning_type=planning_type,
        weather_dependency=_default_weather(raw),
        flexibility=flexibility,
        source=str(raw.get("source", "imported")),
    )


def normalize_friend_profile(raw: dict) -> FriendProfile:
    location = str(raw.get("location", "marienplatz")).strip().lower()
    lat = raw.get("lat")
    lon = raw.get("lon")
    if lat is None or lon is None:
        lat, lon = DEFAULT_LOCATIONS.get(location, DEFAULT_LOCATIONS["marienplatz"])
    social_battery = int(raw.get("social_battery", 50))
    if not 0 <= social_battery <= 100:
        raise ValueError("social_battery must be between 0 and 100")
    walking_tolerance = int(raw.get("walking_tolerance", 25))
    return FriendProfile(
        name=str(raw.get("name", "Friend")),
        location=location,
        lat=float(lat),
        lon=float(lon),
        social_battery=social_battery,
        budget=int(raw.get("budget", 25)),
        interests=_tagset(raw.get("interests")),
        walking_tolerance=walking_tolerance,
    )


def build_group_profile(friends: Iterable[FriendProfile]) -> GroupProfile:
    members = tuple(friends)
    interests = frozenset(tag for friend in members for tag in friend.interests)
    min_budget = min((friend.budget for friend in members), default=0)
    avg_battery = sum(friend.social_battery for friend in members) / max(len(members), 1)
    return GroupProfile(members, interests, min_budget, avg_battery, len(members))


def estimate_travel_time(origin: object, destination: object, walking_mps: float = WALKING_MPS) -> float:
    return _travel_minutes(origin, destination, walking_mps)


def calculate_interest_harmony(group: GroupProfile, sequence: Iterable[PlaceProfile]) -> float:
    plan_tags = frozenset(tag for item in sequence for tag in item.tags)
    if not group.friends or not group.interests:
        return 0.0

    friend_ratios = []
    satisfied = 0
    unique_interest_counts = {interest: sum(interest in friend.interests for friend in group.friends) for interest in group.interests}
    minority_interests = {interest for interest, count in unique_interest_counts.items() if count == 1}
    minority_hits = len(minority_interests & plan_tags)

    for friend in group.friends:
        matched = friend.interests & plan_tags
        ratio = len(matched) / max(len(friend.interests), 1)
        friend_ratios.append(ratio)
        if matched:
            satisfied += 1

    average_match = sum(friend_ratios) / len(friend_ratios)
    satisfied_fraction = satisfied / len(group.friends)
    minority_fraction = minority_hits / max(len(minority_interests), 1) if minority_interests else 0.0
    return clamp(100 * (0.55 * average_match + 0.25 * satisfied_fraction + 0.20 * minority_fraction))


def calculate_battery_fit(group: GroupProfile, event: PlaceProfile) -> float:
    scores = []
    for friend in group.friends:
        preferred_intensity = clamp(friend.social_battery * 0.8, 10, 95)
        preferred_quietness = 100 - preferred_intensity
        preferred_energy = clamp(friend.social_battery * 0.6, 10, 90)
        score = 100 - (
            abs(event.social_intensity - preferred_intensity) * 0.52
            + abs(event.quietness - preferred_quietness) * 0.24
            + abs(event.energy_cost - preferred_energy) * 0.24
        )
        if friend.social_battery < 40 and event.quietness >= 70:
            score += 8
        scores.append(clamp(score))
    return sum(scores) / max(len(scores), 1)


def calculate_travel_fairness(group: GroupProfile, meeting_point: MeetingPoint) -> tuple[float, dict[str, float]]:
    travel_times = {friend.name: estimate_travel_time(friend, meeting_point) for friend in group.friends}
    values = list(travel_times.values())
    if not values:
        return 0.0, travel_times
    average = sum(values) / len(values)
    gap = max(values) - min(values)
    score = clamp(100 - gap * 4.5 - max(0.0, average - 20) * 1.2)
    return score, travel_times


def calculate_budget_fit(group: GroupProfile, plan_cost: int) -> float:
    if not group.friends:
        return 0.0
    margins = [friend.budget - plan_cost for friend in group.friends]
    worst_margin = min(margins)
    if worst_margin < 0:
        return clamp(100 + worst_margin * 12)
    average_margin = sum(margins) / len(margins)
    return clamp(68 + min(32, average_margin * 3.5))


def calculate_time_comfort(
    group: GroupProfile,
    meeting_point: MeetingPoint,
    main_event: EnrichedEvent,
    sequence: Iterable[PlaceProfile],
    travel_times: dict[str, float],
) -> tuple[float, float]:
    shared_transition = estimate_travel_time(meeting_point, main_event)
    sequence_minutes = sum(item.duration for item in sequence)
    total_minutes = sequence_minutes + shared_transition + (max(travel_times.values()) if travel_times else 0.0)
    max_walking = max((friend.walking_tolerance for friend in group.friends), default=0)
    penalty = max(0.0, total_minutes - 180) * 0.9 + max(0.0, max(travel_times.values(), default=0.0) - max_walking) * 2.5
    return clamp(100 - penalty), total_minutes


def calculate_meeting_point_bonus(group: GroupProfile, meeting_point: MeetingPoint, main_event: EnrichedEvent, travel_times: dict[str, float]) -> float:
    centrality = 100 - min(100, (sum(travel_times.values()) / max(len(travel_times), 1)) * 3.0)
    quality = (
        0.35 * meeting_point.quietness
        + 0.25 * meeting_point.flexibility
        + 0.20 * centrality
        + 0.20 * (100 - abs(_distance_km(meeting_point, main_event)) * 12)
    )
    if meeting_point.planning_type == "meeting_point":
        quality += 8
    return clamp(quality / 2)


def calculate_echo_score(group: GroupProfile, plan: EchoPlan | None = None) -> EchoScoreBreakdown:
    if plan is None:
        raise ValueError("plan is required")

    interest_harmony = calculate_interest_harmony(group, plan.sequence)
    battery_fit = calculate_battery_fit(group, plan.main_event)
    travel_fairness = plan.score.travel_fairness
    budget_fit = calculate_budget_fit(group, plan.total_cost)
    time_comfort = plan.score.time_comfort
    meeting_point_bonus = plan.score.meeting_point_bonus

    penalties = dict(plan.score.penalties)
    total = (
        0.30 * interest_harmony
        + 0.25 * battery_fit
        + 0.20 * travel_fairness
        + 0.15 * budget_fit
        + 0.10 * time_comfort
        + meeting_point_bonus
        - sum(penalties.values())
    )
    return EchoScoreBreakdown(
        interest_harmony=interest_harmony,
        battery_fit=battery_fit,
        travel_fairness=travel_fairness,
        budget_fit=budget_fit,
        time_comfort=time_comfort,
        meeting_point_bonus=meeting_point_bonus,
        penalties=penalties,
        total=clamp(total),
    )


def _build_plan(group: GroupProfile, meeting_point: MeetingPoint, main_event: EnrichedEvent) -> EchoPlan | None:
    if not meeting_point.capacity_available or not main_event.capacity_available:
        return None

    sequence: tuple[PlaceProfile, ...] = (meeting_point, main_event)
    travel_fairness, travel_times = calculate_travel_fairness(group, meeting_point)
    total_cost = meeting_point.cost + main_event.cost
    time_comfort, total_minutes = calculate_time_comfort(group, meeting_point, main_event, sequence, travel_times)
    meeting_point_bonus = calculate_meeting_point_bonus(group, meeting_point, main_event, travel_times)
    penalties = {}

    if any(friend.budget < total_cost for friend in group.friends):
        penalties["over_budget"] = max(total_cost - group.min_budget, 0) * 8
    if any(time > friend.walking_tolerance for friend, time in zip(group.friends, travel_times.values())):
        penalties["walking_tolerance"] = 10
    if main_event.social_intensity > group.avg_battery + 20 and group.avg_battery < 55:
        penalties["too_intense"] = 12
    if main_event.quietness < 45 and group.avg_battery < 45:
        penalties["too_loud"] = 10

    provisional = EchoScoreBreakdown(
        interest_harmony=0.0,
        battery_fit=0.0,
        travel_fairness=travel_fairness,
        budget_fit=0.0,
        time_comfort=time_comfort,
        meeting_point_bonus=meeting_point_bonus,
        penalties=penalties,
        total=0.0,
    )
    plan = EchoPlan(
        meeting_point=meeting_point,
        main_event=main_event,
        sequence=sequence,
        friend_travel_times=travel_times,
        average_travel_time=sum(travel_times.values()) / max(len(travel_times), 1),
        min_travel_time=min(travel_times.values(), default=0.0),
        max_travel_time=max(travel_times.values(), default=0.0),
        fairness_gap=max(travel_times.values(), default=0.0) - min(travel_times.values(), default=0.0),
        total_cost=total_cost,
        total_minutes=total_minutes,
        score=provisional,
    )
    scored = calculate_echo_score(group, plan)
    return EchoPlan(
        meeting_point=plan.meeting_point,
        main_event=plan.main_event,
        sequence=plan.sequence,
        friend_travel_times=plan.friend_travel_times,
        average_travel_time=plan.average_travel_time,
        min_travel_time=plan.min_travel_time,
        max_travel_time=plan.max_travel_time,
        fairness_gap=plan.fairness_gap,
        total_cost=plan.total_cost,
        total_minutes=plan.total_minutes,
        score=scored,
    )


def generate_candidate_plans(friends: Iterable[FriendProfile], events: Iterable[PlaceProfile]) -> list[EchoPlan]:
    group = build_group_profile(friends)
    meetings = [event for event in events if event.planning_type == "meeting_point"]
    mains = [event for event in events if event.planning_type == "main_event"]
    plans: list[EchoPlan] = []
    for meeting_point in meetings:
        for main_event in mains:
            plan = _build_plan(group, meeting_point, main_event)
            if plan is not None:
                plans.append(plan)
    return plans


def harmony_pruning(plans: Iterable[EchoPlan]) -> list[EchoPlan]:
    pool = list(plans)
    kept: list[EchoPlan] = []
    for current in pool:
        dominated = False
        for other in pool:
            if other is current:
                continue
            better_or_equal = (
                other.score.total >= current.score.total
                and other.total_cost <= current.total_cost
                and other.total_minutes <= current.total_minutes
                and other.fairness_gap <= current.fairness_gap
            )
            strictly_better = (
                other.score.total > current.score.total
                or other.total_cost < current.total_cost
                or other.total_minutes < current.total_minutes
                or other.fairness_gap < current.fairness_gap
            )
            if better_or_equal and strictly_better:
                dominated = True
                break
        if not dominated:
            kept.append(current)
    return sorted(kept, key=lambda plan: (-plan.score.total, plan.total_cost, plan.total_minutes, plan.fairness_gap))


def run_echo_planner(raw_friends: Iterable[dict], raw_events: Iterable[dict]) -> EchoResult:
    friends = tuple(normalize_friend_profile(friend) if not isinstance(friend, FriendProfile) else friend for friend in raw_friends)
    events = tuple(normalize_enriched_event(event) if not isinstance(event, PlaceProfile) else event for event in raw_events)
    group = build_group_profile(friends)
    plans = harmony_pruning(generate_candidate_plans(friends, events))
    best_plan = plans[0] if plans else None
    return EchoResult(best_plan=best_plan, plans=tuple(plans), group=group)


def demo_data() -> tuple[list[FriendProfile], list[dict]]:
    friends = [
        {"name": "Friend A", "location": "Schwabing", "social_battery": 35, "budget": 20, "interests": {"art", "books", "calm"}, "walking_tolerance": 25},
        {"name": "Friend B", "location": "Maxvorstadt", "social_battery": 55, "budget": 25, "interests": {"music", "food", "social"}, "walking_tolerance": 30},
        {"name": "Friend C", "location": "Haidhausen", "social_battery": 42, "budget": 15, "interests": {"books", "indoor", "creative"}, "walking_tolerance": 20},
    ]
    events = [
        {"id": "MP01", "name": "Gasteig Cafe", "cost": 3, "time": "evening", "capacity": True, "group": "small", "tags": ["coffee", "calm", "indoor"], "energy": "low", "lat": 48.1310, "lon": 11.5914, "source": "imported", "duration": 20, "social_intensity": 18, "quietness": 88, "energy_cost": 12, "planning_type": "meeting_point", "weather_dependency": "indoor", "flexibility": 82},
        {"id": "MP02", "name": "Marienplatz Coffee Spot", "cost": 4, "time": "evening", "capacity": True, "group": "small", "tags": ["coffee", "social", "indoor"], "energy": "low", "lat": 48.1372, "lon": 11.5755, "source": "imported", "duration": 25, "social_intensity": 24, "quietness": 76, "energy_cost": 14, "planning_type": "meeting_point", "weather_dependency": "indoor", "flexibility": 84},
        {"id": "EV01", "name": "Lost Weekend Book Club", "cost": 5, "time": "evening", "capacity": True, "group": "small", "tags": ["books", "calm", "indoor"], "energy": "low", "lat": 48.1514, "lon": 11.5802, "source": "imported", "duration": 90, "social_intensity": 25, "quietness": 85, "energy_cost": 20, "planning_type": "main_event", "weather_dependency": "indoor", "flexibility": 70},
        {"id": "EV02", "name": "Kunstareal Gallery Crawl", "cost": 12, "time": "afternoon", "capacity": True, "group": "medium", "tags": ["art", "museum", "social"], "energy": "medium", "lat": 48.1488, "lon": 11.5706, "source": "imported", "duration": 110, "social_intensity": 45, "quietness": 60, "energy_cost": 40, "planning_type": "main_event", "weather_dependency": "indoor", "flexibility": 58},
    ]
    return friends, events


def run_demo() -> None:
    friends, events = demo_data()
    result = run_echo_planner(friends, events)
    if not result.best_plan:
        print("No valid ECHO plan found")
        return
    plan = result.best_plan
    print("Best ECHO plan")
    print(plan.meeting_point.name, "->", plan.main_event.name)
    print("Score:", round(plan.score.total, 1))


if __name__ == "__main__":
    run_demo()
