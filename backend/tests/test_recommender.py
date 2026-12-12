import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from backend.agent import _early_response, respond
from backend.catalog import load_catalog, retrieve_assessments
from backend.main import app
from backend.models import ChatRequest


class RecommenderTests(unittest.IsolatedAsyncioTestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = load_catalog()
        cls.client = TestClient(app)

    def test_health_schema_is_exact(self):
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})
        paths = {route.path for route in app.routes}
        self.assertEqual(paths, {"/health", "/chat"})

    def test_vague_request_clarifies_without_recommendations(self):
        response = self.client.post(
            "/chat",
            json={"messages": [{"role": "user", "content": "I need an assessment"}]},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            set(response.json()),
            {"reply", "recommendations", "end_of_conversation"},
        )
        self.assertEqual(response.json()["recommendations"], [])

    def test_request_reserves_the_eighth_message_for_the_reply(self):
        messages = [
            {"role": "user" if index % 2 == 0 else "assistant", "content": "context"}
            for index in range(8)
        ]
        with self.assertRaises(ValueError):
            ChatRequest(messages=messages)

    def test_retrieval_finds_a_catalogue_item_for_java_roles(self):
        results = retrieve_assessments(
            [{"role": "user", "content": "Hiring a Java developer"}],
            self.catalog,
        )
        self.assertIn("Java 8 (New)", [assessment.name for assessment in results])

    def test_opq_and_gsa_aliases_are_treated_as_catalogue_mentions(self):
        result = _early_response(
            "What is the difference between OPQ and GSA?",
            [{"role": "user", "content": "What is the difference between OPQ and GSA?"}],
            self.catalog,
        )
        self.assertIsNone(result)

    async def test_model_selection_is_limited_to_catalogue_names(self):
        messages = [
            {
                "role": "user",
                "content": "Hiring a Java developer who works with stakeholders",
            }
        ]
        output = {
            "action": "recommend",
            "reply": "These assessments match the role.",
            "assessment_names": ["Java 8 (New)", "Invented assessment"],
            "end_of_conversation": False,
        }
        with (
            patch("backend.agent.get_llm_settings", return_value=("key", "https://example.test", "model")),
            patch("backend.agent._call_model", new=AsyncMock(return_value=output)),
        ):
            result = await respond(messages, self.catalog)

        self.assertEqual([item.name for item in result.recommendations], ["Java 8 (New)"])
        self.assertTrue(result.recommendations[0].url.startswith("https://www.shl.com/"))


if __name__ == "__main__":
    unittest.main()
