from __future__ import annotations

from dataclasses import dataclass
from heapq import heappush, heappushpop
from itertools import count
from typing import Iterable


ENERGY_SCORE = {"low": 25, "medium": 55, "high": 90}


@dataclass(frozen=True)
class UserProfile:
    user_id: str
    mood: str
    social_battery: int
    budget: int
    available_time: str
    interests: frozenset[str]
    preferred_group_size: str


@dataclass(frozen=True)
class Event:
    event_id: str
    name: str
    cost: int
    time: str
    capacity_available: bool
    group_size: str
    tags: frozenset[str]
    energy_level: str


@dataclass(frozen=True)
class Recommendation:
    event: Event
    score: float
    components: dict[str, float]
    explanation: list[str]


def normalize_profile(raw: dict) -> UserProfile:
    """Convert notebook/browser-style dictionaries into a validated profile."""
    social_battery = int(raw["social_battery"])
    if not 0 <= social_battery <= 100:
        raise ValueError("social_battery must be between 0 and 100")

    return UserProfile(
        user_id=str(raw["user_id"]),
        mood=str(raw["mood"]).lower(),
        social_battery=social_battery,
        budget=int(raw["budget"]),
        available_time=str(raw["available_time"]).lower(),
        interests=frozenset(str(item).lower() for item in raw["interests"]),
        preferred_group_size=str(raw["preferred_group_size"]).lower(),
    )


def normalize_event(raw: dict) -> Event:
    return Event(
        event_id=str(raw["event_id"]),
        name=str(raw["name"]),
        cost=int(raw["cost"]),
        time=str(raw["time"]).lower(),
        capacity_available=bool(raw["capacity_available"]),
        group_size=str(raw["group_size"]).lower(),
        tags=frozenset(str(item).lower() for item in raw["tags"]),
        energy_level=str(raw["energy_level"]).lower(),
    )


def rejection_reasons(user: UserProfile, event: Event) -> list[str]:
    reasons: list[str] = []
    if event.cost > user.budget:
        reasons.append("over budget")
    if event.time != user.available_time:
        reasons.append("wrong time")
    if not event.capacity_available:
        reasons.append("full capacity")
    if event.group_size != user.preferred_group_size:
        reasons.append("group-size mismatch")
    return reasons


def is_valid_event(user: UserProfile, event: Event) -> bool:
    return not rejection_reasons(user, event)


def add_to_index(index: dict[str, set[str]], key: str, event_id: str) -> None:
    if key not in index:
        index[key] = set()
    index[key].add(event_id)


def build_hash_indexes(events: Iterable[Event]) -> dict[str, dict[str, set[str]]]:
    """Build hash-table indexes that avoid scanning all events for every lookup."""
    indexes: dict[str, dict[str, set[str]]] = {
        "by_time": {},
        "by_group_size": {},
        "by_tag": {},
    }
    for event in events:
        add_to_index(indexes["by_time"], event.time, event.event_id)
        add_to_index(indexes["by_group_size"], event.group_size, event.event_id)
        for tag in event.tags:
            add_to_index(indexes["by_tag"], tag, event.event_id)
    return indexes


def indexed_candidate_ids(
    user: UserProfile,
    indexes: dict[str, dict[str, set[str]]],
) -> set[str]:
    """Use hash-table buckets and set intersection to find likely candidates."""
    time_matches = indexes["by_time"].get(user.available_time, set())
    group_matches = indexes["by_group_size"].get(user.preferred_group_size, set())
    interest_matches: set[str] = set()
    for interest in user.interests:
        interest_matches.update(indexes["by_tag"].get(interest, set()))

    candidate_ids = time_matches & group_matches
    if interest_matches:
        candidate_ids &= interest_matches
    return candidate_ids


def compatibility_score(user: UserProfile, event: Event) -> Recommendation:
    matching_interests = user.interests & event.tags
    target_energy = user.social_battery
    event_energy = ENERGY_SCORE[event.energy_level]
    energy_distance = abs(target_energy - event_energy)

    interest_points = len(matching_interests) * 18
    mood_points = 16 if user.mood in event.tags else 0
    energy_points = max(0, 30 - energy_distance * 0.45)
    budget_points = 14 * ((user.budget - event.cost) / max(user.budget, 1))
    calm_bonus = 8 if user.social_battery < 45 and "calm" in event.tags else 0

    components = {
        "interests": round(interest_points, 2),
        "mood": round(mood_points, 2),
        "energy": round(energy_points, 2),
        "budget": round(budget_points, 2),
        "low_battery_bonus": round(calm_bonus, 2),
    }
    total = round(sum(components.values()), 2)

    explanation = []
    if matching_interests:
        explanation.append("matches " + ", ".join(sorted(matching_interests)))
    if user.mood in event.tags:
        explanation.append(f"fits mood: {user.mood}")
    explanation.append(f"{event.energy_level} energy event")
    explanation.append(f"${user.budget - event.cost} budget left")

    return Recommendation(event, total, components, explanation)


def recommend_top_k(
    user: UserProfile,
    events: Iterable[Event],
    k: int = 3,
) -> tuple[list[Recommendation], dict[str, list[str]]]:
    """Return top-k recommendations with a fixed-size min heap.

    Complexity: O(n log k) time after filtering and O(k) extra heap space.
    """
    if k <= 0:
        return [], {}

    heap: list[tuple[float, int, Recommendation]] = []
    rejected: dict[str, list[str]] = {}
    tie_breaker = count()

    for event in events:
        reasons = rejection_reasons(user, event)
        if reasons:
            rejected[event.name] = reasons
            continue

        recommendation = compatibility_score(user, event)
        item = (recommendation.score, next(tie_breaker), recommendation)
        if len(heap) < k:
            heappush(heap, item)
        else:
            heappushpop(heap, item)

    ranked = [item[2] for item in sorted(heap, key=lambda item: item[0], reverse=True)]
    return ranked, rejected


def build_recommendation_graph(
    user: UserProfile,
    recommendations: Iterable[Recommendation],
) -> dict[str, list[tuple[str, float]]]:
    """Represent user, interests, and events as a weighted adjacency list."""
    graph: dict[str, list[tuple[str, float]]] = {"user": []}

    for interest in sorted(user.interests):
        interest_node = f"interest:{interest}"
        graph["user"].append((interest_node, 1.0))
        graph.setdefault(interest_node, [])

    for recommendation in recommendations:
        event_node = f"event:{recommendation.event.event_id}"
        graph.setdefault(event_node, [])
        for interest in user.interests & recommendation.event.tags:
            interest_node = f"interest:{interest}"
            graph.setdefault(interest_node, []).append((event_node, recommendation.score))

    return graph


def demo_data() -> tuple[UserProfile, list[Event]]:
    user = normalize_profile(
        {
            "user_id": "U001",
            "mood": "calm",
            "social_battery": 40,
            "budget": 25,
            "available_time": "evening",
            "interests": {"music", "art", "food"},
            "preferred_group_size": "small",
        }
    )

    events = [
        {"event_id": "E001", "name": "Small Jazz Night at Unterfahrt", "cost": 15, "time": "evening", "capacity_available": True, "group_size": "small", "tags": {"music", "calm", "indoor"}, "energy_level": "low"},
        {"event_id": "E002", "name": "Viktualienmarkt Food Walk", "cost": 30, "time": "evening", "capacity_available": True, "group_size": "large", "tags": {"food", "outdoor", "social"}, "energy_level": "high"},
        {"event_id": "E003", "name": "Lenbachhaus Art Workshop", "cost": 20, "time": "evening", "capacity_available": True, "group_size": "small", "tags": {"art", "calm", "creative"}, "energy_level": "low"},
        {"event_id": "E004", "name": "Glockenbach Club Night", "cost": 25, "time": "night", "capacity_available": True, "group_size": "large", "tags": {"music", "party", "social"}, "energy_level": "high"},
        {"event_id": "E005", "name": "Gasteig Library Meetup", "cost": 0, "time": "evening", "capacity_available": True, "group_size": "small", "tags": {"books", "calm", "social"}, "energy_level": "low"},
        {"event_id": "E006", "name": "Schwabing Pottery Studio", "cost": 18, "time": "afternoon", "capacity_available": True, "group_size": "small", "tags": {"art", "creative", "calm"}, "energy_level": "low"},
        {"event_id": "E007", "name": "Hofgarten Board Games", "cost": 10, "time": "evening", "capacity_available": True, "group_size": "small", "tags": {"games", "social", "calm"}, "energy_level": "medium"},
        {"event_id": "E008", "name": "Olympiapark Open-Air Concert", "cost": 22, "time": "evening", "capacity_available": True, "group_size": "large", "tags": {"music", "outdoor", "social"}, "energy_level": "high"},
        {"event_id": "E009", "name": "Pinakothek Late Opening", "cost": 12, "time": "evening", "capacity_available": True, "group_size": "small", "tags": {"art", "calm", "indoor"}, "energy_level": "low"},
        {"event_id": "E010", "name": "Rio Filmpalast Screening", "cost": 8, "time": "evening", "capacity_available": False, "group_size": "small", "tags": {"film", "calm", "indoor"}, "energy_level": "low"},
    ]
    return user, [normalize_event(event) for event in events]


def run_demo() -> None:
    user, events = demo_data()
    recommendations, rejected = recommend_top_k(user, events, k=3)
    indexes = build_hash_indexes(events)
    graph = build_recommendation_graph(user, recommendations)

    print("Top recommendations")
    for index, rec in enumerate(recommendations, start=1):
        why = "; ".join(rec.explanation)
        print(f"{index}. {rec.event.name} - score {rec.score}: {why}")

    print(f"\nRejected by hard constraints: {len(rejected)}")
    for name, reasons in rejected.items():
        print(f"- {name}: {', '.join(reasons)}")

    print(f"\nHash index buckets: {sum(len(bucket) for bucket in indexes.values())}")
    print(f"Graph nodes: {len(graph)}")


if __name__ == "__main__":
    run_demo()
