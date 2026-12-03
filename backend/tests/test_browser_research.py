import unittest

from fastapi import HTTPException

from app.browser_research import extract_page, is_public_host, parse_http_url


class BrowserResearchTests(unittest.IsolatedAsyncioTestCase):
    def test_rejects_non_http_urls(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            parse_http_url("file:///etc/passwd")

        self.assertEqual(raised.exception.status_code, 422)

    def test_rejects_urls_with_credentials(self) -> None:
        with self.assertRaises(HTTPException):
            parse_http_url("https://user:password@example.com")

    async def test_blocks_local_and_private_hosts(self) -> None:
        cache: dict[str, bool] = {}

        self.assertFalse(await is_public_host("localhost", cache))
        self.assertFalse(await is_public_host("127.0.0.1", cache))
        self.assertFalse(await is_public_host("::1", cache))

    async def test_does_not_open_loopback_pages(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            await extract_page("http://127.0.0.1/")

        self.assertEqual(raised.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main()
