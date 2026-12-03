import asyncio
import ipaddress
import socket
from urllib.parse import SplitResult, urlsplit

from fastapi import HTTPException
from playwright.async_api import Error as PlaywrightError
from playwright.async_api import Route
from playwright.async_api import TimeoutError as PlaywrightTimeoutError
from playwright.async_api import async_playwright
from pydantic import BaseModel, Field, field_validator

MAX_CONTENT_LENGTH = 20_000
NAVIGATION_TIMEOUT_MS = 15_000
DNS_TIMEOUT_SECONDS = 3
BLOCKED_HOST_SUFFIXES = (".localhost", ".local", ".internal", ".test", ".invalid")


class BrowseRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2048)

    @field_validator("url", mode="before")
    @classmethod
    def trim_url(cls, value: object) -> object:
        return value.strip() if isinstance(value, str) else value


class BrowseResponse(BaseModel):
    title: str
    url: str
    content: str
    truncated: bool


def parse_http_url(url: str) -> SplitResult:
    try:
        parsed = urlsplit(url)
    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail="Enter a valid public HTTP or HTTPS page URL.",
        ) from error
    if (
        parsed.scheme not in {"http", "https"}
        or not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
    ):
        raise HTTPException(
            status_code=422,
            detail="Enter a valid public HTTP or HTTPS page URL.",
        )
    try:
        parsed.port
    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail="Enter a valid public HTTP or HTTPS page URL.",
        ) from error
    return parsed


async def is_public_host(host: str, cache: dict[str, bool]) -> bool:
    normalized_host = host.lower().rstrip(".")
    if normalized_host in cache:
        return cache[normalized_host]
    if normalized_host == "localhost" or normalized_host.endswith(BLOCKED_HOST_SUFFIXES):
        cache[normalized_host] = False
        return False

    try:
        address = ipaddress.ip_address(normalized_host)
    except ValueError:
        try:
            records = await asyncio.wait_for(
                asyncio.get_running_loop().getaddrinfo(
                    normalized_host,
                    None,
                    type=socket.SOCK_STREAM,
                ),
                timeout=DNS_TIMEOUT_SECONDS,
            )
        except (OSError, TimeoutError):
            cache[normalized_host] = False
            return False
        addresses = {record[4][0] for record in records}
        is_public = bool(addresses) and all(
            ipaddress.ip_address(item).is_global for item in addresses
        )
    else:
        is_public = address.is_global

    cache[normalized_host] = is_public
    return is_public


async def extract_page(url: str) -> BrowseResponse:
    parsed_url = parse_http_url(url)
    host_cache: dict[str, bool] = {}
    if not await is_public_host(parsed_url.hostname or "", host_cache):
        raise HTTPException(
            status_code=400,
            detail="Only publicly accessible website URLs can be read.",
        )

    blocked_navigation = False
    try:
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            try:
                context = await browser.new_context(service_workers="block")
                page = await context.new_page()

                async def guard_request(route: Route) -> None:
                    nonlocal blocked_navigation
                    try:
                        request_url = parse_http_url(route.request.url)
                    except HTTPException:
                        if (
                            route.request.is_navigation_request()
                            and route.request.frame == page.main_frame
                        ):
                            blocked_navigation = True
                        await route.abort()
                        return
                    is_allowed = await is_public_host(
                        request_url.hostname or "",
                        host_cache,
                    )
                    if not is_allowed:
                        if (
                            route.request.is_navigation_request()
                            and route.request.frame == page.main_frame
                        ):
                            blocked_navigation = True
                        await route.abort()
                        return
                    await route.continue_()

                await page.route("**/*", guard_request)
                await page.goto(
                    url,
                    wait_until="domcontentloaded",
                    timeout=NAVIGATION_TIMEOUT_MS,
                )
                page_data = await page.evaluate(
                    """() => {
                      const root =
                        document.querySelector('main, article, [role="main"]') ||
                        document.body;
                      root
                        .querySelectorAll(
                          'script, style, noscript, svg, nav, header, footer, aside, form, button'
                        )
                        .forEach((element) => element.remove());
                      return {
                        title: document.title || location.hostname,
                        content: root.innerText || '',
                      };
                    }"""
                )
                content = "\n".join(
                    line.strip()
                    for line in page_data["content"].splitlines()
                    if line.strip()
                )
                truncated = len(content) > MAX_CONTENT_LENGTH
                return BrowseResponse(
                    title=page_data["title"],
                    url=page.url,
                    content=content[:MAX_CONTENT_LENGTH],
                    truncated=truncated,
                )
            finally:
                await browser.close()
    except PlaywrightTimeoutError as error:
        raise HTTPException(
            status_code=504,
            detail="The page took too long to load.",
        ) from error
    except PlaywrightError as error:
        if blocked_navigation:
            raise HTTPException(
                status_code=400,
                detail="The page redirected to a non-public address and was blocked.",
            ) from error
        raise HTTPException(
            status_code=502,
            detail="The browser could not load this page.",
        ) from error
