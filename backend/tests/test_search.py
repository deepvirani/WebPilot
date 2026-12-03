import unittest
from unittest.mock import MagicMock, patch

from ddgs.exceptions import DDGSException
from fastapi import HTTPException

from app.web_search import SearchRequest, search_web


class SearchEndpointTests(unittest.TestCase):
    @patch("app.web_search.DDGS")
    def test_returns_normalized_search_results(self, ddgs: MagicMock) -> None:
        ddgs.return_value.text.return_value = [
            {
                "title": "FastAPI",
                "href": "https://fastapi.tiangolo.com/",
                "body": "A Python API framework.",
            }
        ]

        response = search_web(SearchRequest(query="  FastAPI  "))

        self.assertEqual(response.query, "FastAPI")
        self.assertEqual(
            [result.model_dump() for result in response.results],
            [
                {
                    "title": "FastAPI",
                    "url": "https://fastapi.tiangolo.com/",
                    "snippet": "A Python API framework.",
                }
            ],
        )

    @patch("app.web_search.DDGS")
    def test_no_matches_returns_empty_results(self, ddgs: MagicMock) -> None:
        ddgs.return_value.text.side_effect = DDGSException("No results found.")

        response = search_web(SearchRequest(query="unknown topic"))

        self.assertEqual(response.results, [])

    @patch("app.web_search.DDGS")
    def test_provider_failure_is_reported(self, ddgs: MagicMock) -> None:
        ddgs.return_value.text.side_effect = DDGSException("provider unavailable")

        with self.assertRaises(HTTPException) as raised:
            search_web(SearchRequest(query="FastAPI"))

        self.assertEqual(raised.exception.status_code, 502)


if __name__ == "__main__":
    unittest.main()
