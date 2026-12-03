import { useState } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { createReportFilename, createResearchReport } from './report.js';

function CitationLinks({ sourceIds, sourcesById }) {
  return (
    <span className="report-citations">
      {sourceIds.map((sourceId) => {
        const source = sourcesById.get(sourceId);
        return source ? (
          <a href={source.url} key={sourceId} rel="noreferrer" target="_blank">{sourceId}</a>
        ) : (
          <span key={sourceId}>{sourceId}</span>
        );
      })}
    </span>
  );
}

function ReportFinding({ finding, sourcesById }) {
  return (
    <li>
      <p>{finding.claim}</p>
      <span className="report-citation-label">Sources:</span>
      <CitationLinks sourceIds={finding.source_ids} sourcesById={sourcesById} />
    </li>
  );
}

export default function ReportSection({ researchData }) {
  const [report, setReport] = useState(null);
  const [exportError, setExportError] = useState('');
  const sourcesById = new Map(researchData.sources.map((source) => [source.source_id, source]));

  function handleGenerateReport() {
    const generatedAt = new Date();
    setReport({
      generatedAt,
      markdown: createResearchReport(researchData, generatedAt),
    });
    setExportError('');
  }

  function handleDownload() {
    try {
      const blob = new Blob([report.markdown], { type: 'text/markdown;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = createReportFilename(researchData.task, report.generatedAt);
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setExportError('');
    } catch (error) {
      setExportError(
        error instanceof Error ? `Could not download the report: ${error.message}` : 'Could not download the report.',
      );
    }
  }

  return (
    <section className="report-section" aria-labelledby="report-section-title">
      <div className="report-section-heading">
        <div>
          <h3 id="report-section-title">Research report</h3>
          <p>Turn the source-backed findings into a report you can save or print.</p>
        </div>
        {!report && (
          <button className="report-button" type="button" onClick={handleGenerateReport}>
            <FileText size={14} />
            Generate report
          </button>
        )}
      </div>
      {report && (
        <>
          <div className="report-actions">
            <span>Generated {report.generatedAt.toLocaleDateString()}</span>
            <div>
              <button className="report-button" type="button" onClick={handleDownload}>
                <Download size={14} />
                Download Markdown
              </button>
              <button className="report-button" type="button" onClick={() => window.print()}>
                <Printer size={14} />
                Print / Save as PDF
              </button>
            </div>
          </div>
          {exportError && <p className="report-export-error" role="alert">{exportError}</p>}
          <article className="report-document" aria-label="Generated research report">
            <header>
              <span className="report-kicker">WEBPILOT RESEARCH REPORT</span>
              <h2>{researchData.task}</h2>
              <p>{report.generatedAt.toLocaleDateString()} · {researchData.sources.length} sources</p>
            </header>
            <section>
              <h3>Executive summary</h3>
              {researchData.findings.length ? (
                <ul className="report-finding-list">
                  {researchData.findings.slice(0, 3).map((finding, index) => (
                    <ReportFinding
                      finding={finding}
                      key={`${index}-${finding.claim}`}
                      sourcesById={sourcesById}
                    />
                  ))}
                </ul>
              ) : <p>No supported findings were returned.</p>}
            </section>
            {researchData.findings.length > 3 && (
              <section>
                <h3>Key findings</h3>
                <ol className="report-finding-list">
                  {researchData.findings.slice(3).map((finding, index) => (
                    <ReportFinding
                      finding={finding}
                      key={`${index}-${finding.claim}`}
                      sourcesById={sourcesById}
                    />
                  ))}
                </ol>
              </section>
            )}
            {researchData.comparisons.length > 0 && (
              <section>
                <h3>Cross-source comparisons</h3>
                <div className="report-comparisons">
                  {researchData.comparisons.map((comparison) => (
                    <div key={comparison.dimension}>
                      <h4>{comparison.dimension}</h4>
                      <p>{comparison.summary}</p>
                      <span className="report-citation-label">Sources:</span>
                      <CitationLinks sourceIds={comparison.source_ids} sourcesById={sourcesById} />
                    </div>
                  ))}
                </div>
              </section>
            )}
            <section>
              <h3>Sources</h3>
              <ol className="report-source-list">
                {researchData.sources.map((source) => (
                  <li key={source.source_id}>
                    <a href={source.url} rel="noreferrer" target="_blank">
                      <strong>{source.source_id} · {source.title}</strong>
                    </a>
                    <p>{source.summary}</p>
                    <span>{source.url}</span>
                  </li>
                ))}
              </ol>
            </section>
            {researchData.limitations.length > 0 && (
              <section>
                <h3>Limitations</h3>
                <ul>
                  {researchData.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}
                </ul>
              </section>
            )}
            {researchData.warnings.length > 0 && (
              <section>
                <h3>Source access notes</h3>
                <ul>
                  {researchData.warnings.map((warning) => (
                    <li key={warning.source_id}>{warning.source_id}: {warning.message}</li>
                  ))}
                </ul>
              </section>
            )}
          </article>
        </>
      )}
    </section>
  );
}
