from urllib.parse import urlsplit

from ddgs import DDGS
from ddgs.exceptions import DDGSException, RatelimitException, TimeoutException
from fastapi import HTTPException
from pydantic import BaseModel, Field, field_validator


class SearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=300)

    @field_validator("query", mode="before")
    @classmethod
    def trim_query(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class SearchResult(BaseModel):
    title: str
    url: str
    snippet: str


class SearchResponse(BaseModel):
    query: str
    results: list[SearchResult]


def search_web(
    request: SearchRequest,
    *,
    max_results: int = 8,
) -> SearchResponse:
    try:
        matches = DDGS().text(request.query, max_results=max_results)
    except RatelimitException as error:
        raise HTTPException(
            status_code=503,
            detail="The search provider is rate limiting requests. Try again shortly.",
        ) from error
    except TimeoutException as error:
        raise HTTPException(
            status_code=504,
            detail="The search provider timed out. Try again.",
        ) from error
    except DDGSException as error:
        if str(error) == "No results found.":
            matches = []
        else:
            raise HTTPException(
                status_code=502,
                detail="The search provider failed to return results.",
            ) from error

    results: list[SearchResult] = []
    for match in matches:
        title = match.get("title")
        url = match.get("href")
        snippet = match.get("body")
        parsed_url = urlsplit(url) if isinstance(url, str) else None
        if (
            not isinstance(title, str)
            or not title
            or not isinstance(snippet, str)
            or parsed_url is None
            or parsed_url.scheme not in {"http", "https"}
            or not parsed_url.netloc
        ):
            raise HTTPException(
                status_code=502,
                detail="The search provider returned an invalid result.",
            )
        results.append(SearchResult(title=title, url=url, snippet=snippet))

    return SearchResponse(query=request.query, results=results)
