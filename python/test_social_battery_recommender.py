import unittest

from social_battery_recommender import (
    build_hash_indexes,
    build_recommendation_graph,
    demo_data,
    indexed_candidate_ids,
    is_valid_event,
    recommend_top_k,
)


class RecommenderTests(unittest.TestCase):
    def test_recommendations_respect_hard_constraints(self):
        user, events = demo_data()
        recommendations, _ = recommend_top_k(user, events, k=3)

        self.assertTrue(recommendations)
        for recommendation in recommendations:
            self.assertTrue(is_valid_event(user, recommendation.event))

    def test_recommendations_are_sorted_by_score(self):
        user, events = demo_data()
        recommendations, _ = recommend_top_k(user, events, k=3)
        scores = [recommendation.score for recommendation in recommendations]

        self.assertEqual(scores, sorted(scores, reverse=True))

    def test_top_k_limit_is_enforced(self):
        user, events = demo_data()
        recommendations, _ = recommend_top_k(user, events, k=2)

        self.assertEqual(len(recommendations), 2)

    def test_hash_indexes_find_candidates(self):
        user, events = demo_data()
        indexes = build_hash_indexes(events)
        candidates = indexed_candidate_ids(user, indexes)

        self.assertIn("E001", candidates)
        self.assertIn("E003", candidates)
        self.assertIn("E009", candidates)

    def test_recommendation_graph_contains_interest_edges(self):
        user, events = demo_data()
        recommendations, _ = recommend_top_k(user, events, k=3)
        graph = build_recommendation_graph(user, recommendations)

        self.assertIn("user", graph)
        self.assertIn("interest:art", graph)
        self.assertTrue(any(node.startswith("event:") for node, _ in graph["interest:art"]))


if __name__ == "__main__":
    unittest.main()
