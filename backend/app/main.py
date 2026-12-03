import os

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware

from app.browser_research import BrowseRequest, BrowseResponse, extract_page
from app.planner import PlanRequest, PlanResponse, plan_research
from app.research_engine import ResearchRequest, ResearchResponse, run_research
from app.web_search import SearchRequest, SearchResponse, search_web as perform_search

app = FastAPI(
    title="WebPilot API",
    description="Backend API for the WebPilot research workspace.",
    version="0.1.0",
)

frontend_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "WEBPILOT_FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Welcome to the WebPilot API"}


@app.get("/health")
def read_health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/search", response_model=SearchResponse)
def search_web(request: SearchRequest) -> SearchResponse:
    return perform_search(request)


@app.post("/browse", response_model=BrowseResponse)
async def browse_page(request: BrowseRequest) -> BrowseResponse:
    return await extract_page(request.url)


@app.post("/plan", response_model=PlanResponse)
def create_research_plan(request: PlanRequest) -> PlanResponse:
    return plan_research(request)


@app.post("/research", response_model=ResearchResponse)
async def research_task(request: ResearchRequest) -> ResearchResponse:
    return await run_research(request)


@app.get("/favicon.ico", include_in_schema=False)
def read_favicon() -> Response:
    return Response(status_code=204)
