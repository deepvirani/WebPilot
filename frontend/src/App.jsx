import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Compass,
  FileText,
  Globe2,
  Layers3,
  ListChecks,
  Link2,
  LoaderCircle,
  Menu,
  Play,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { checkApiHealth, planResearch, readPage, runResearch, searchWeb } from './api.js';
import ReportSection from './ReportSection.jsx';
import {
  addResearchTask,
  clearResearchHistory,
  loadResearchHistory,
  saveResearchHistory,
} from './history.js';

const suggestions = [
  'Compare the leading project management tools for small teams',
  'What are the latest developments in sustainable aviation?',
  'Research the best practices for onboarding remote employees',
];

function App() {
  const [task, setTask] = useState('');
  const [initialHistory] = useState(() => loadResearchHistory());
  const [researchHistory, setResearchHistory] = useState(initialHistory.entries);
  const [historyError, setHistoryError] = useState(initialHistory.error);
  const [apiStatus, setApiStatus] = useState('checking');
  const [searchState, setSearchState] = useState('idle');
  const [searchResults, setSearchResults] = useState([]);
  const [searchedQuery, setSearchedQuery] = useState('');
  const [searchError, setSearchError] = useState('');
  const [readingUrl, setReadingUrl] = useState('');
  const [readingState, setReadingState] = useState('idle');
  const [pageData, setPageData] = useState(null);
  const [readingError, setReadingError] = useState('');
  const [planningState, setPlanningState] = useState('idle');
  const [planningTask, setPlanningTask] = useState('');
  const [researchPlan, setResearchPlan] = useState(null);
  const [planningError, setPlanningError] = useState('');
  const [researchState, setResearchState] = useState('idle');
  const [researchData, setResearchData] = useState(null);
  const [researchError, setResearchError] = useState('');

  useEffect(() => {
    let active = true;

    checkApiHealth()
      .then(() => {
        if (active) setApiStatus('connected');
      })
      .catch(() => {
        if (active) setApiStatus('disconnected');
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    const query = task.trim();
    if (!query || searchState === 'loading' || researchState === 'loading') return;

    setSearchState('loading');
    setSearchResults([]);
    setSearchError('');
    setReadingUrl('');
    setReadingState('idle');
    setPageData(null);
    setReadingError('');
    setSearchedQuery(query);
    try {
      const response = await searchWeb(query);
      setSearchResults(response.results);
      setSearchState('success');
    } catch (error) {
      setSearchError(error.message);
      setSearchState('error');
    }
  }

  function useSuggestion(suggestion) {
    setTask(suggestion);
    setPlanningState('idle');
    setResearchPlan(null);
    setPlanningError('');
    setResearchState('idle');
    setResearchData(null);
    setResearchError('');
  }

  function useHistoryTask(historyTask) {
    setTask(historyTask);
    setSearchState('idle');
    setSearchResults([]);
    setSearchedQuery('');
    setSearchError('');
    setReadingUrl('');
    setReadingState('idle');
    setPageData(null);
    setReadingError('');
    setPlanningState('idle');
    setResearchPlan(null);
    setPlanningError('');
    setResearchState('idle');
    setResearchData(null);
    setResearchError('');
  }

  function handleClearHistory() {
    try {
      clearResearchHistory();
      setResearchHistory([]);
      setHistoryError('');
    } catch (error) {
      setHistoryError(error.message);
    }
  }

  async function handlePlan() {
    const taskInput = task.trim();
    if (!taskInput || planningState === 'loading') return;

    setPlanningState('loading');
    setPlanningTask(taskInput);
    setResearchPlan(null);
    setPlanningError('');
    try {
      const response = await planResearch(taskInput);
      setResearchPlan(response);
      setPlanningState('success');
    } catch (error) {
      setPlanningError(error.message);
      setPlanningState('error');
    }
  }

  async function handleResearch() {
    const taskInput = task.trim();
    if (
      !taskInput
      || searchState === 'loading'
      || researchState === 'loading'
      || planningState === 'loading'
    ) return;

    const existingPlan = researchPlan?.task === taskInput ? researchPlan : undefined;
    setResearchState('loading');
    setResearchData(null);
    setResearchError('');
    try {
      const response = await runResearch(taskInput, existingPlan);
      setResearchData(response);
      setResearchState('success');
      setPlanningTask(taskInput);
      setResearchPlan(response.plan);
      setPlanningState('success');
      setPlanningError('');
      const updatedHistory = addResearchTask(researchHistory, taskInput);
      setResearchHistory(updatedHistory);
      try {
        saveResearchHistory(updatedHistory);
        setHistoryError('');
      } catch (error) {
        setHistoryError(error.message);
      }
    } catch (error) {
      setResearchError(error.message);
      setResearchState('error');
    }
  }

  async function handleReadPage(url) {
    setReadingUrl(url);
    setReadingState('loading');
    setPageData(null);
    setReadingError('');
    try {
      const response = await readPage(url);
      setPageData(response);
      setReadingState('success');
    } catch (error) {
      setReadingError(error.message);
      setReadingState('error');
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="WebPilot home">
          <span className="brand-mark"><Compass size={21} strokeWidth={2.2} /></span>
          <span>webpilot</span>
        </a>

        <button className="workspace-picker" type="button">
          <span className="workspace-avatar">W</span>
          <span className="workspace-copy">
            <span className="workspace-label">WORKSPACE</span>
            <span className="workspace-name">Personal</span>
          </span>
          <ChevronDown size={16} className="muted-icon" />
        </button>

        <div className="nav-section-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="nav-item active" href="#new-research">
            <Search size={17} />
            <span>New research</span>
            <span className="nav-shortcut">⌘ K</span>
          </a>
          <a className="nav-item" href="#research-history">
            <Layers3 size={17} />
            <span>Research library</span>
          </a>
        </nav>

        <div className="sidebar-divider" />
        <div className="history-heading" id="research-history">
          <span className="nav-section-label">RECENT</span>
          <button
            type="button"
            aria-label="Start a new research task"
            onClick={() => document.getElementById('research-task')?.focus()}
          >
            <Plus size={15} />
          </button>
        </div>
        {historyError && <p className="history-error" role="alert">{historyError}</p>}
        {researchHistory.length === 0 ? (
          <div className="history-empty">Completed tasks will appear here.</div>
        ) : (
          <ul className="history-list">
            {researchHistory.map((entry) => (
              <li key={`${entry.task}:${entry.completedAt}`}>
                <button
                  type="button"
                  className="history-task"
                  disabled={researchState === 'loading'}
                  onClick={() => useHistoryTask(entry.task)}
                  title={entry.task}
                >
                  <span className="history-task-name">{entry.task}</span>
                  <span className="history-task-date">
                    {new Date(entry.completedAt).toLocaleDateString()}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {(researchHistory.length > 0 || historyError) && (
          <button
            type="button"
            className="history-clear"
            onClick={handleClearHistory}
            disabled={researchState === 'loading'}
          >
            Clear history
          </button>
        )}

        <div className="sidebar-bottom">
          <div className="api-card">
            <span className={`api-dot ${apiStatus}`} />
            <span className="api-card-copy">
              <span className="api-title">Backend API</span>
              <span className="api-state">
                {apiStatus === 'checking' && 'Checking connection'}
                {apiStatus === 'connected' && 'Connected'}
                {apiStatus === 'disconnected' && 'Not connected'}
              </span>
            </span>
            {apiStatus === 'connected' ? (
              <Check size={15} className="api-check" />
            ) : apiStatus === 'checking' ? (
              <LoaderCircle size={15} className="spin muted-icon" />
            ) : (
              <span className="api-alert">!</span>
            )}
          </div>
          <button className="nav-item settings-link" type="button">
            <Settings2 size={17} />
            <span>Settings</span>
          </button>
          <div className="profile">
            <div className="profile-avatar">D</div>
            <div className="profile-copy">
              <span className="profile-name">Your workspace</span>
              <span className="profile-plan">Personal plan</span>
            </div>
            <CircleHelp size={17} className="muted-icon" />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <strong>New research</strong>
          </div>
          <div className="topbar-actions">
            <span className="secure-label"><ShieldCheck size={14} /> Private workspace</span>
            <button type="button" className="icon-button mobile-menu" aria-label="Open menu">
              <Menu size={19} />
            </button>
            <div className="topbar-avatar">D</div>
          </div>
        </header>

        <section className="content-wrap" id="new-research">
          <div className="welcome">
            <div className="eyebrow"><span className="eyebrow-line" /> YOUR RESEARCH, ON AUTOPILOT</div>
            <h1>Good research starts<br className="title-break" /> with a <span>good question.</span></h1>
            <p className="welcome-description">
              Tell WebPilot what you want to learn. We’ll find the sources and bring the important details together.
            </p>
          </div>

          <form className="research-form" onSubmit={handleSubmit}>
            <label htmlFor="research-task">WHAT DO YOU WANT TO SEARCH?</label>
            <div className="input-wrap">
              <textarea
                id="research-task"
                value={task}
                disabled={planningState === 'loading' || researchState === 'loading'}
                onChange={(event) => {
                  setTask(event.target.value);
                  setPlanningState('idle');
                  setResearchPlan(null);
                  setPlanningError('');
                  setResearchState('idle');
                  setResearchData(null);
                  setResearchError('');
                }}
                placeholder="e.g. Compare the top 5 password managers for small businesses..."
                rows={3}
                maxLength={300}
              />
              <div className="input-footer">
                <span className="input-hint"><Sparkles size={14} /> Be specific for better results</span>
                <div className="research-actions">
                  <button
                    className="plan-button"
                    type="button"
                    onClick={handlePlan}
                    disabled={!task.trim() || planningState === 'loading' || researchState === 'loading'}
                  >
                    {planningState === 'loading'
                      ? <LoaderCircle size={15} className="spin" />
                      : <ListChecks size={15} />}
                    <span>{planningState === 'loading' ? 'Planning...' : 'Plan research'}</span>
                  </button>
                  <button
                    className="research-button"
                    type="submit"
                    disabled={!task.trim() || searchState === 'loading' || researchState === 'loading'}
                  >
                    {searchState === 'loading' ? <LoaderCircle size={16} className="spin" /> : <Search size={16} />}
                    <span>{searchState === 'loading' ? 'Searching...' : 'Search the web'}</span>
                    <ArrowUpRight size={15} />
                  </button>
                  <button
                    className="run-research-button"
                    type="button"
                    onClick={handleResearch}
                    disabled={
                      !task.trim()
                      || searchState === 'loading'
                      || researchState === 'loading'
                      || planningState === 'loading'
                    }
                  >
                    {researchState === 'loading'
                      ? <LoaderCircle size={15} className="spin" />
                      : <Play size={14} fill="currentColor" />}
                    <span>{researchState === 'loading' ? 'Researching...' : 'Run research'}</span>
                  </button>
                </div>
              </div>
            </div>
            <div className="suggestions">
              <span className="suggestions-label">TRY ASKING</span>
              {suggestions.map((suggestion) => (
                <button
                  type="button"
                  className="suggestion-chip"
                  key={suggestion}
                  onClick={() => useSuggestion(suggestion)}
                  disabled={planningState === 'loading' || researchState === 'loading'}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </form>

          {planningState !== 'idle' && (
            <section className="plan-section" aria-labelledby="plan-title">
              <div className="results-heading">
                <div>
                  <h2 id="plan-title">Research plan</h2>
                  <p>{planningTask}</p>
                </div>
                <span className="result-count">
                  {planningState === 'success' ? `${researchPlan.steps.length} steps` : 'Planner'}
                </span>
              </div>
              {planningState === 'loading' && (
                <div className="search-message" role="status">
                  <LoaderCircle size={22} className="spin" />
                  <h3>Building your research plan...</h3>
                  <p>Breaking your task into focused research steps.</p>
                </div>
              )}
              {planningState === 'error' && (
                <div className="search-message search-error" role="alert">
                  <h3>Planning couldn’t be completed</h3>
                  <p>{planningError}</p>
                </div>
              )}
              {planningState === 'success' && researchPlan && (
                <div className="plan-content" aria-live="polite">
                  <div className="plan-objective">
                    <span>OBJECTIVE</span>
                    <p>{researchPlan.objective}</p>
                  </div>
                  <ol className="plan-steps">
                    {researchPlan.steps.map((step, index) => (
                      <li className="plan-step" key={`${index}-${step.title}`}>
                        <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
                        <div className="step-content">
                          <h3>{step.title}</h3>
                          <p>{step.description}</p>
                          <div className="planned-queries">
                            {step.search_queries.map((query) => (
                              <span className="planned-query" key={query}>{query}</span>
                            ))}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </section>
          )}

          {researchState !== 'idle' && (
            <section className="research-panel" aria-labelledby="research-title">
              <div className="results-heading">
                <div>
                  <h2 id="research-title">Research findings</h2>
                  <p>{researchData?.task || task}</p>
                </div>
                <span className="result-count">
                  {researchState === 'success' ? `${researchData.sources.length} sources` : 'Research'}
                </span>
              </div>
              {researchState === 'loading' && (
                <div className="search-message" role="status">
                  <LoaderCircle size={22} className="spin" />
                  <h3>Researching across sources...</h3>
                  <p>Searching, reading pages, and organizing evidence. This may take a little while.</p>
                </div>
              )}
              {researchState === 'error' && (
                <div className="search-message search-error" role="alert">
                  <h3>Research couldn’t be completed</h3>
                  <p>{researchError}</p>
                </div>
              )}
              {researchState === 'success' && researchData && (
                <div className="research-content" aria-live="polite">
                  <section className="evidence-section">
                    <h3>Key findings</h3>
                    <ol className="finding-list">
                      {researchData.findings.map((finding, index) => (
                        <li className="finding-item" key={`${index}-${finding.claim}`}>
                          <p>{finding.claim}</p>
                          <div className="citation-list">
                            {finding.source_ids.map((sourceId) => (
                              <a className="source-citation" href={`#source-${sourceId}`} key={sourceId}>
                                {sourceId}
                              </a>
                            ))}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                  {researchData.comparisons.length > 0 && (
                    <section className="evidence-section">
                      <h3>Across sources</h3>
                      <div className="comparison-list">
                        {researchData.comparisons.map((comparison) => (
                          <article className="comparison-card" key={comparison.dimension}>
                            <h4>{comparison.dimension}</h4>
                            <p>{comparison.summary}</p>
                            <div className="citation-list">
                              {comparison.source_ids.map((sourceId) => (
                                <a className="source-citation" href={`#source-${sourceId}`} key={sourceId}>
                                  {sourceId}
                                </a>
                              ))}
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>
                  )}
                  <section className="evidence-section">
                    <h3>Sources</h3>
                    <ol className="source-list">
                      {researchData.sources.map((source) => (
                        <li className="source-card" id={`source-${source.source_id}`} key={source.source_id}>
                          <a href={source.url} target="_blank" rel="noreferrer">
                            <span className="source-id">{source.source_id}</span>
                            <span>{source.title}</span>
                            <ArrowUpRight size={13} />
                          </a>
                          <p>{source.summary}</p>
                          <span className="result-url">{source.url}</span>
                        </li>
                      ))}
                    </ol>
                  </section>
                  {researchData.limitations.length > 0 && (
                    <section className="research-limitations">
                      <h3>Limitations</h3>
                      <ul>
                        {researchData.limitations.map((limitation) => (
                          <li key={limitation}>{limitation}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                  {researchData.warnings.length > 0 && (
                    <section className="research-warnings" role="status">
                      <strong>Some pages could not be read</strong>
                      {researchData.warnings.map((warning) => (
                        <p key={warning.source_id}>{warning.source_id}: {warning.message}</p>
                      ))}
                    </section>
                  )}
                  <ReportSection researchData={researchData} />
                </div>
              )}
            </section>
          )}

          <section className="results-section" aria-labelledby="results-title">
            <div className="results-heading">
              <div>
                <h2 id="results-title">Web search results</h2>
                <p>
                  {searchedQuery ? `Results for “${searchedQuery}”` : 'Relevant pages from across the web'}
                </p>
              </div>
              <span className="result-count">
                {searchState === 'loading'
                  ? 'Searching'
                  : `${searchResults.length} ${searchResults.length === 1 ? 'result' : 'results'}`}
              </span>
            </div>
            {searchState === 'idle' && (
              <div className="empty-results">
                <div className="empty-illustration">
                  <div className="orbit orbit-one" />
                  <div className="orbit orbit-two" />
                  <div className="illustration-globe"><Globe2 size={26} strokeWidth={1.5} /></div>
                  <div className="float-icon float-file"><FileText size={16} /></div>
                  <div className="float-icon float-link"><Link2 size={15} /></div>
                  <div className="sparkle sparkle-a">✳</div>
                  <div className="sparkle sparkle-b">✦</div>
                </div>
                <h3>Ready to explore</h3>
                <p>Search the web for a topic above<br />and relevant pages will show up here.</p>
                <button
                  type="button"
                  className="empty-action"
                  onClick={() => document.getElementById('research-task')?.focus()}
                >
                  <Plus size={15} /> Start a web search
                </button>
              </div>
            )}
            {searchState === 'loading' && (
              <div className="search-message" role="status">
                <LoaderCircle size={22} className="spin" />
                <h3>Searching the web...</h3>
                <p>Finding relevant pages for your query.</p>
              </div>
            )}
            {searchState === 'error' && (
              <div className="search-message search-error" role="alert">
                <h3>Search couldn’t be completed</h3>
                <p>{searchError}</p>
                <button className="empty-action" type="button" onClick={handleSubmit}>
                  Try again
                </button>
              </div>
            )}
            {searchState === 'success' && searchResults.length === 0 && (
              <div className="search-message">
                <h3>No results found</h3>
                <p>Try a different search phrase.</p>
              </div>
            )}
            {searchState === 'success' && searchResults.length > 0 && (
              <ol className="search-results" aria-live="polite">
                {searchResults.map((result) => (
                  <li className="search-result" key={result.url}>
                    <a href={result.url} target="_blank" rel="noreferrer">
                      <span>{result.title}</span>
                      <ArrowUpRight size={14} />
                    </a>
                    <p>{result.snippet}</p>
                    <div className="result-actions">
                      <span className="result-url">{result.url}</span>
                      <button
                        type="button"
                        className="read-page-button"
                        onClick={() => handleReadPage(result.url)}
                        disabled={readingState === 'loading' && readingUrl === result.url}
                      >
                        {readingState === 'loading' && readingUrl === result.url
                          ? <LoaderCircle size={13} className="spin" />
                          : <BookOpen size={13} />}
                        {readingState === 'loading' && readingUrl === result.url ? 'Reading...' : 'Read page'}
                      </button>
                    </div>
                    {readingUrl === result.url && readingState === 'loading' && (
                      <div className="page-extract-status" role="status">
                        <LoaderCircle size={15} className="spin" />
                        Opening the page and extracting readable text...
                      </div>
                    )}
                    {readingUrl === result.url && readingState === 'error' && (
                      <div className="page-extract-status page-extract-error" role="alert">
                        {readingError}
                      </div>
                    )}
                    {readingUrl === result.url && readingState === 'success' && pageData && (
                      <div className="page-extract">
                        <div className="page-extract-heading">
                          <strong>{pageData.title}</strong>
                          <span>{pageData.truncated ? 'Preview (content trimmed)' : 'Extracted page content'}</span>
                        </div>
                        <pre>{pageData.content || 'No readable text was found on this page.'}</pre>
                        {pageData.truncated && (
                          <p className="truncate-note">Showing the first 20,000 characters.</p>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>

          <footer className="page-footer">
            <span><span className="footer-dot" /> {apiStatus === 'connected' ? 'WEB SEARCH IS READY' : 'CHECKING BACKEND CONNECTION'}</span>
            <span>Search: DuckDuckGo · AI: Gemini</span>
          </footer>
        </section>
      </main>
    </div>
  );
}

export default App;
