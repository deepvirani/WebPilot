import unittest

from fastapi.testclient import TestClient

from app.main import app


class ApplicationTests(unittest.TestCase):
    def test_allows_preflight_from_local_frontend(self) -> None:
        with TestClient(app) as client:
            response = client.options(
                "/research",
                headers={
                    "Origin": "http://localhost:5173",
                    "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "content-type",
                },
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.headers["access-control-allow-origin"],
            "http://localhost:5173",
        )

    def test_does_not_allow_unconfigured_frontend_origins(self) -> None:
        with TestClient(app) as client:
            response = client.options(
                "/research",
                headers={
                    "Origin": "https://untrusted.example",
                    "Access-Control-Request-Method": "POST",
                    "Access-Control-Request-Headers": "content-type",
                },
            )

        self.assertNotIn("access-control-allow-origin", response.headers)


if __name__ == "__main__":
    unittest.main()
