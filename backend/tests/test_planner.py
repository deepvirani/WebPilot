import json
import os
import unittest
from unittest.mock import patch

from fastapi import HTTPException
from google.genai.errors import APIError

from app.planner import PlanRequest, plan_research


class ResearchPlannerTests(unittest.TestCase):
    def test_requires_a_gemini_api_key(self) -> None:
        with (
            patch.dict(os.environ, {}, clear=True),
            patch("app.gemini.get_config_value", return_value=None),
        ):
            with self.assertRaises(HTTPException) as raised:
                plan_research(PlanRequest(task="Compare solar panels"))

        self.assertEqual(raised.exception.status_code, 503)

    def test_returns_a_validated_structured_plan(self) -> None:
        generated_plan = {
            "objective": "Compare the options using reliable sources.",
            "steps": [
                {
                    "title": f"Research dimension {index}",
                    "description": "Review reliable sources for this dimension.",
                    "search_queries": [f"solar panels comparison {index}"],
                }
                for index in range(1, 4)
            ],
        }
        with (
            patch(
                "app.gemini.get_config_value",
                side_effect=lambda name: "test-key" if name == "GEMINI_API_KEY" else None,
            ),
            patch("app.gemini.genai.Client") as create_client,
        ):
            create_client.return_value.models.generate_content.return_value.text = (
                json.dumps(generated_plan)
            )

            response = plan_research(PlanRequest(task="  Compare solar panels  "))

        self.assertEqual(response.task, "Compare solar panels")
        self.assertEqual(response.objective, generated_plan["objective"])
        self.assertEqual(len(response.steps), 3)
        self.assertEqual(
            create_client.return_value.models.generate_content.call_args.kwargs["model"],
            "gemini-4-hydrogen",
        )
        create_client.return_value.close.assert_called_once()

    def test_explains_when_gemini_model_is_not_found(self) -> None:
        with (
            patch(
                "app.gemini.get_config_value",
                side_effect=lambda name: "test-key" if name == "GEMINI_API_KEY" else None,
            ),
            patch("app.gemini.genai.Client") as create_client,
        ):
            create_client.return_value.models.generate_content.side_effect = APIError(
                404,
                {"error": {"message": "Model not found"}},
            )

            with self.assertRaises(HTTPException) as raised:
                plan_research(PlanRequest(task="Compare solar panels"))

        self.assertEqual(raised.exception.status_code, 502)
        self.assertIn("gemini-4-hydrogen", raised.exception.detail)
        self.assertIn("model access", raised.exception.detail)
        create_client.return_value.close.assert_called_once()

    def test_explains_temporary_gemini_unavailability(self) -> None:
        with (
            patch(
                "app.gemini.get_config_value",
                side_effect=lambda name: "test-key" if name == "GEMINI_API_KEY" else None,
            ),
            patch("app.gemini.genai.Client") as create_client,
        ):
            create_client.return_value.models.generate_content.side_effect = APIError(
                503,
                {"error": {"message": "Service unavailable"}},
            )

            with self.assertRaises(HTTPException) as raised:
                plan_research(PlanRequest(task="Compare solar panels"))

        self.assertEqual(raised.exception.status_code, 502)
        self.assertIn("temporarily unavailable", raised.exception.detail)
        self.assertIn("Wait briefly", raised.exception.detail)
        create_client.return_value.close.assert_called_once()

    def test_reads_a_key_added_to_dotenv_after_startup(self) -> None:
        with (
            patch.dict(
                os.environ,
                {"GEMINI_API_KEY": "replace_with_your_key_when_needed"},
                clear=True,
            ),
            patch(
                "app.gemini.dotenv_values",
                return_value={"GEMINI_API_KEY": "local-test-key"},
            ),
        ):
            from app.gemini import get_config_value

            key = get_config_value("GEMINI_API_KEY")

        self.assertEqual(key, "local-test-key")


if __name__ == "__main__":
    unittest.main()
