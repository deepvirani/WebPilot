import json
import unittest
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException

from app.planner import PlanResponse, ResearchStep
from app.research_engine import (
    ResearchAnalysis,
    ResearchRequest,
    SourceDocument,
    analyze_sources,
    find_sources,
    run_research,
)
from app.web_search import SearchRequest, SearchResponse, SearchResult


def build_plan() -> PlanResponse:
    return PlanResponse(
        task="Compare solar panels",
        objective="Compare solar panels using reliable sources.",
        steps=[
            ResearchStep(
                title=f"Research topic {index}",
                description="Review evidence for this topic.",
                search_queries=[f"solar panels topic {index}"],
            )
            for index in range(1, 4)
        ],
    )


class ResearchEngineTests(unittest.IsolatedAsyncioTestCase):
    async def test_source_search_is_bounded_and_deduplicates_queries(self) -> None:
        plan = PlanResponse(
            task="Compare solar panels",
            objective="Compare solar panels.",
            steps=[
                ResearchStep(
                    title=f"Step {index}",
                    description="Compare evidence.",
                    search_queries=queries,
                )
                for index, queries in enumerate(
                    [
                        ["solar panels", " solar panels "],
                        ["installation cost", "durability"],
                        ["efficiency"],
                    ],
                    1,
                )
            ],
        )

        def fake_search(request: SearchRequest, *, max_results: int) -> SearchResponse:
            return SearchResponse(
                query=request.query,
                results=[
                    SearchResult(
                        title=request.query,
                        url=f"https://example.com/{request.query.replace(' ', '-')}",
                        snippet="Source snippet",
                    )
                ],
            )

        with patch("app.research_engine.search_web", side_effect=fake_search) as search:
            results = await find_sources(plan)

        self.assertEqual(len(results), 4)
        self.assertEqual(search.call_count, 4)
        self.assertTrue(all(call.kwargs["max_results"] == 2 for call in search.call_args_list))

    async def test_source_search_stops_at_six_sources(self) -> None:
        plan = build_plan()

        def fake_search(request: SearchRequest, *, max_results: int) -> SearchResponse:
            return SearchResponse(
                query=request.query,
                results=[
                    SearchResult(
                        title=f"{request.query} {index}",
                        url=f"https://example.com/{request.query.replace(' ', '-')}-{index}",
                        snippet="Source snippet",
                    )
                    for index in range(max_results)
                ],
            )

        with patch("app.research_engine.search_web", side_effect=fake_search) as search:
            results = await find_sources(plan)

        self.assertEqual(len(results), 6)
        self.assertEqual(search.call_count, 3)

    def test_accepts_citations_to_gathered_sources(self) -> None:
        generated = {
            "source_summaries": [{"source_id": "S1", "summary": "A source summary."}],
            "findings": [{"claim": "Supported claim.", "source_ids": ["S1"]}],
            "comparisons": [],
            "limitations": [],
        }
        source = SourceDocument(
            source_id="S1",
            title="Source",
            url="https://example.com",
            snippet="Snippet",
            content="Readable page content.",
        )
        with patch(
            "app.research_engine.generate_structured_response",
            return_value=json.dumps(generated),
        ):
            analysis = analyze_sources("Compare solar panels", build_plan(), [source])

        self.assertEqual(analysis.findings[0].source_ids, ["S1"])

    def test_rejects_citations_to_sources_that_were_not_read(self) -> None:
        generated = {
            "source_summaries": [{"source_id": "S1", "summary": "A source summary."}],
            "findings": [{"claim": "Unsupported claim.", "source_ids": ["S2"]}],
            "comparisons": [],
            "limitations": [],
        }
        source = SourceDocument(
            source_id="S1",
            title="Source",
            url="https://example.com",
            snippet="Snippet",
            content="Readable page content.",
        )
        with patch(
            "app.research_engine.generate_structured_response",
            return_value=json.dumps(generated),
        ):
            with self.assertRaises(HTTPException) as raised:
                analyze_sources("Compare solar panels", build_plan(), [source])

        self.assertEqual(raised.exception.status_code, 502)

    async def test_runs_with_existing_plan_and_returns_source_summaries(self) -> None:
        plan = build_plan()
        candidate = SearchResult(
            title="Solar panels",
            url="https://example.com/solar",
            snippet="A source snippet.",
        )
        source = SourceDocument(
            source_id="S1",
            title="Solar panel guide",
            url="https://example.com/solar",
            snippet=candidate.snippet,
            content="Solar panels convert sunlight into electricity.",
        )
        analysis = ResearchAnalysis(
            source_summaries=[{"source_id": "S1", "summary": "Explains solar panels."}],
            findings=[{"claim": "Panels convert sunlight into electricity.", "source_ids": ["S1"]}],
            comparisons=[],
            limitations=[],
        )
        with (
            patch("app.research_engine.find_sources", new=AsyncMock(return_value=[candidate])),
            patch(
                "app.research_engine.read_sources",
                new=AsyncMock(return_value=([source], [])),
            ),
            patch("app.research_engine.analyze_sources", return_value=analysis),
        ):
            response = await run_research(
                ResearchRequest(task=plan.task, plan=plan)
            )

        self.assertEqual(response.sources[0].source_id, "S1")
        self.assertEqual(response.sources[0].summary, "Explains solar panels.")
        self.assertEqual(response.findings[0].source_ids, ["S1"])


if __name__ == "__main__":
    unittest.main()
