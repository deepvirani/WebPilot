# WebPilot

WebPilot is an AI-powered web research assistant. Phase 7 provides a React dashboard, DuckDuckGo search, Playwright-powered page extraction, Gemini-generated research plans, evidence-organized findings, source-cited report exports, local task history, and deployment configuration.

## Project structure

```text
webpilot/
├── backend/
│   ├── app/
│   │   ├── browser_research.py
│   │   ├── gemini.py
│   │   ├── main.py
│   │   ├── planner.py
│   │   ├── research_engine.py
│   │   └── web_search.py
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── ReportSection.jsx
│   │   ├── history.js
│   │   ├── api.js
│   │   ├── report.js
│   │   └── *.test.js
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── .env.example
├── .gitignore
├── .github/
│   └── workflows/ci.yml
├── render.yaml
└── README.md
```

## Requirements

- Node.js 18 or later and npm
- Python 3.10 or later

## Run the backend

From the project root, create and activate a virtual environment, then install the backend dependencies:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
playwright install chromium
uvicorn app.main:app --reload
```

The API is available at `http://127.0.0.1:8000`.

On Windows PowerShell, activate the environment with:

```powershell
.venv\Scripts\Activate.ps1
```

## Run the frontend

In a second terminal, from the project root:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`). The Vite development server proxies `/api/*` requests to the backend at `http://127.0.0.1:8000`.

Run the frontend tests from `frontend/`:

```bash
npm test
```

## Verify the API connection

With both servers running:

1. Open the frontend. The sidebar's **Backend API** indicator should show **Connected**.
2. Visit `http://127.0.0.1:8000/` to verify the root endpoint.
3. Visit `http://127.0.0.1:8000/health` to verify the health endpoint.
4. Or run `curl http://127.0.0.1:8000/health` and confirm it returns `{"status":"ok"}`.

## Search the web

Enter a topic in the dashboard and select **Search the web**. WebPilot sends the query to the backend, which searches DuckDuckGo and returns up to eight results with titles, snippets, and source links. The query is sent to DuckDuckGo; do not enter sensitive information.

The endpoint can also be called directly:

```bash
curl -X POST http://127.0.0.1:8000/search \
  -H "Content-Type: application/json" \
  -d '{"query":"FastAPI getting started"}'
```

The frontend displays search loading and error states.
API failures retain backend error details; connectivity and malformed responses show actionable messages.

## Read a search result

Select **Read page** on a search result to load the public page in a headless Chromium browser and extract its main readable text. WebPilot blocks non-public addresses and limits extracted content to 20,000 characters. Browser page requests are made by the backend; only read pages you trust.

The endpoint can be called directly:

```bash
curl -X POST http://127.0.0.1:8000/browse \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}'
```

Run the backend tests from the project root:

```bash
cd backend
python -m unittest discover -s tests
```

## Create a research plan

Copy `.env.example` to `backend/.env`, then add your Gemini API key to that local file:

```bash
cp -n .env.example backend/.env
```

Keep the key private; `.env` is ignored by Git. The backend reads `GEMINI_API_KEY` from `backend/.env` or the project-root `.env`; keys in frontend environment files are not used. The task is sent to Gemini when you select **Plan research**. Planning returns an objective, ordered steps, and suggested search queries; it does not run those searches. If no key is configured, the planner reports that setup is required.

The endpoint can be called directly:

```bash
curl -X POST http://127.0.0.1:8000/plan \
  -H "Content-Type: application/json" \
  -d '{"task":"Compare solar panel options for a small home"}'
```

`GEMINI_MODEL` can optionally be set in `backend/.env`; it defaults to `gemini-4-hydrogen`.
If Gemini returns HTTP 503, the service or model may be temporarily unavailable; wait briefly and retry. WebPilot does not automatically retry generation calls, to avoid duplicate API usage.

## Generate and export a report

After **Run research** completes, select **Generate report** in the research findings panel. WebPilot builds a report locally from the returned findings, source citations, comparisons, limitations, and page-access notes; report generation does not make another Gemini request. Download it as Markdown or use **Print / Save as PDF** in the browser's print dialog.

## Run multi-source research

Select **Run research** to execute the current plan (or create one first), search up to four planned queries, read up to six unique public pages, then organize supported findings and comparisons with source citations. If some pages cannot be read, successful sources are still analyzed and the UI lists warnings. The research task and extracted page text are sent to Gemini for analysis. The resulting evidence can be formatted as a downloadable Markdown or print-ready report.

The endpoint accepts a task and can optionally reuse a matching plan:

```bash
curl -X POST http://127.0.0.1:8000/research \
  -H "Content-Type: application/json" \
  -d '{"task":"Compare solar panel options for a small home"}'
```

Gemini API access is required for planning and source analysis. Search queries are sent to DuckDuckGo, and only public web pages are read.

## Recent task history

After a successful **Run research**, WebPilot saves the task and completion date in this browser's local storage. It keeps at most 20 tasks and does not save findings or source content in history. Select a saved task to put it back in the input, then run research again. Use **Clear history** to remove the locally saved tasks.

## Environment variables

Copy `.env.example` to `backend/.env` when backend secrets are needed. `.env` files are ignored by Git. Never put private API keys in frontend `VITE_*` variables, because values exposed to Vite are included in browser code.

## Deploy to Vercel and Render

The repository includes a Render Blueprint in `render.yaml` for the FastAPI backend and Vercel settings in `frontend/vercel.json` for the Vite frontend.

1. Create a Render Blueprint from the repository. Set the prompted `GEMINI_API_KEY` in Render's environment settings and set `WEBPILOT_FRONTEND_ORIGINS` to the exact Vercel site origin (for example, `https://your-webpilot.vercel.app`). Do not commit the key.
2. Create a Vercel project from the same repository and set its **Root Directory** to `frontend`. Configure `VITE_API_BASE_URL` as the deployed Render backend origin (for example, `https://webpilot-api.onrender.com`) with no trailing slash.
3. Deploy both services. Confirm the Vercel frontend can reach the Render `/health` endpoint; if the Vercel domain changes, update `WEBPILOT_FRONTEND_ORIGINS` in Render and redeploy the backend.

The backend permits browser requests only from the local development origins by default. The deployed Vercel origin must be explicitly configured in Render.
