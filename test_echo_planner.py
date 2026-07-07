import unittest
from dataclasses import replace

from echo_planner import (
    EchoPlan,
    EchoScoreBreakdown,
    MeetingPoint,
    EnrichedEvent,
    build_group_profile,
    calculate_battery_fit,
    calculate_budget_fit,
    calculate_travel_fairness,
    generate_candidate_plans,
    harmony_pruning,
    normalize_enriched_event,
    normalize_friend_profile,
    run_echo_planner,
)


class EchoPlannerTests(unittest.TestCase):
    def setUp(self):
        self.friends = [
            {"name": "Friend A", "location": "Schwabing", "social_battery": 35, "budget": 20, "interests": {"art", "books", "calm"}, "walking_tolerance": 25},
            {"name": "Friend B", "location": "Maxvorstadt", "social_battery": 55, "budget": 25, "interests": {"music", "food", "social"}, "walking_tolerance": 30},
            {"name": "Friend C", "location": "Haidhausen", "social_battery": 42, "budget": 15, "interests": {"books", "indoor", "creative"}, "walking_tolerance": 20},
        ]
        self.events = [
            {"id": "MP01", "name": "Gasteig Cafe", "cost": 3, "time": "evening", "capacity": True, "group": "small", "tags": ["coffee", "calm", "indoor"], "energy": "low", "lat": 48.1310, "lon": 11.5914, "source": "imported", "duration": 20, "social_intensity": 18, "quietness": 88, "energy_cost": 12, "planning_type": "meeting_point", "weather_dependency": "indoor", "flexibility": 82},
            {"id": "MP02", "name": "Marienplatz Coffee Spot", "cost": 4, "time": "evening", "capacity": True, "group": "small", "tags": ["coffee", "social", "indoor"], "energy": "low", "lat": 48.1372, "lon": 11.5755, "source": "imported", "duration": 25, "social_intensity": 24, "quietness": 76, "energy_cost": 14, "planning_type": "meeting_point", "weather_dependency": "indoor", "flexibility": 84},
            {"id": "EV01", "name": "Lost Weekend Book Club", "cost": 5, "time": "evening", "capacity": True, "group": "small", "tags": ["books", "calm", "indoor"], "energy": "low", "lat": 48.1514, "lon": 11.5802, "source": "imported", "duration": 90, "social_intensity": 25, "quietness": 85, "energy_cost": 20, "planning_type": "main_event", "weather_dependency": "indoor", "flexibility": 70},
            {"id": "EV02", "name": "DJ Night", "cost": 15, "time": "night", "capacity": True, "group": "large", "tags": ["music", "party", "social"], "energy": "high", "lat": 48.1430, "lon": 11.5600, "source": "imported", "duration": 150, "social_intensity": 92, "quietness": 10, "energy_cost": 88, "planning_type": "main_event", "weather_dependency": "indoor", "flexibility": 35},
        ]

    def test_echo_returns_plan_and_meeting_point(self):
        result = run_echo_planner(self.friends, self.events)

        self.assertIsNotNone(result.best_plan)
        self.assertGreaterEqual(len(result.plans), 1)
        self.assertIn(result.best_plan.meeting_point.name, {"Gasteig Cafe", "Marienplatz Coffee Spot"})
        self.assertGreaterEqual(result.best_plan.score.total, 0)
        self.assertLessEqual(result.best_plan.score.total, 100)

    def test_battery_fit_prefers_low_intensity_high_quietness(self):
        group = build_group_profile(normalize_friend_profile(friend) for friend in self.friends)
        low_event = normalize_enriched_event({
            "id": "LOW",
            "name": "Quiet Book Club",
            "cost": 5,
            "time": "evening",
            "capacity": True,
            "group": "small",
            "tags": ["books", "calm", "indoor"],
            "energy": "low",
            "lat": 48.1514,
            "lon": 11.5802,
            "social_intensity": 20,
            "quietness": 90,
            "energy_cost": 18,
            "planning_type": "main_event",
            "weather_dependency": "indoor",
            "flexibility": 72,
        })
        high_event = normalize_enriched_event({
            "id": "HIGH",
            "name": "Loud DJ Night",
            "cost": 5,
            "time": "evening",
            "capacity": True,
            "group": "large",
            "tags": ["music", "party", "social"],
            "energy": "high",
            "lat": 48.1430,
            "lon": 11.5600,
            "social_intensity": 92,
            "quietness": 10,
            "energy_cost": 88,
            "planning_type": "main_event",
            "weather_dependency": "indoor",
            "flexibility": 35,
        })

        self.assertGreater(calculate_battery_fit(group, low_event), calculate_battery_fit(group, high_event))

    def test_budget_fit_penalizes_over_budget_plans(self):
        group = build_group_profile(normalize_friend_profile(friend) for friend in self.friends)

        self.assertGreater(calculate_budget_fit(group, 10), calculate_budget_fit(group, 40))

    def test_travel_fairness_calculates_gap(self):
        group = build_group_profile(normalize_friend_profile(friend) for friend in self.friends)
        meeting_point = normalize_enriched_event({
            "id": "MP",
            "name": "Fair Point",
            "cost": 0,
            "time": "evening",
            "capacity": True,
            "group": "small",
            "tags": ["meetup", "calm"],
            "energy": "low",
            "lat": 48.1372,
            "lon": 11.5755,
            "social_intensity": 12,
            "quietness": 90,
            "energy_cost": 8,
            "planning_type": "meeting_point",
            "weather_dependency": "mixed",
            "flexibility": 90,
        })

        score, times = calculate_travel_fairness(group, meeting_point)
        self.assertEqual(len(times), 3)
        self.assertGreaterEqual(score, 0)
        self.assertLessEqual(score, 100)
        self.assertGreaterEqual(max(times.values()) - min(times.values()), 0)

    def test_harmony_pruning_removes_dominated_plans(self):
        result = run_echo_planner(self.friends, self.events)
        best = result.best_plan
        dominated = replace(
            best,
            total_cost=best.total_cost + 10,
            total_minutes=best.total_minutes + 30,
            fairness_gap=best.fairness_gap + 5,
            score=replace(best.score, total=max(0, best.score.total - 15)),
        )
        kept = harmony_pruning([best, dominated])

        self.assertEqual(len(kept), 1)
        self.assertEqual(kept[0].meeting_point.name, best.meeting_point.name)

    def test_multiple_friend_inputs_are_supported(self):
        friends = self.friends + [
            {"name": "Friend D", "location": "Odeonsplatz", "social_battery": 60, "budget": 30, "interests": {"art", "music"}, "walking_tolerance": 35},
        ]
        result = run_echo_planner(friends, self.events)

        self.assertEqual(result.group.total_friends, 4)
        self.assertIsNotNone(result.best_plan)
        self.assertEqual(len(result.best_plan.friend_travel_times), 4)


if __name__ == "__main__":
    unittest.main()
