function escapeMarkdown(value) {
  return String(value).replace(/([\\`*_{}\[\]()#+.!|<>])/g, '\\$1');
}

function formatCitationLinks(sourceIds, sourcesById) {
  return sourceIds.map((sourceId) => {
    const source = sourcesById.get(sourceId);
    return source ? `[${sourceId}](<${encodeURI(source.url)}>)` : escapeMarkdown(sourceId);
  }).join(', ');
}

export function createResearchReport(researchData, generatedAt = new Date()) {
  const sources = researchData.sources ?? [];
  const sourcesById = new Map(sources.map((source) => [source.source_id, source]));
  const findings = researchData.findings ?? [];
  const comparisons = researchData.comparisons ?? [];
  const limitations = researchData.limitations ?? [];
  const warnings = researchData.warnings ?? [];
  const generatedDate = generatedAt.toISOString().slice(0, 10);
  const lines = [
    `# Research report: ${escapeMarkdown(researchData.task)}`,
    '',
    `**Generated:** ${generatedDate}`,
    '',
    '## Research question',
    '',
    escapeMarkdown(researchData.task),
    '',
    '## Executive summary',
    '',
  ];

  if (findings.length) {
    for (const finding of findings.slice(0, 3)) {
      lines.push(
        `- ${escapeMarkdown(finding.claim)}  `,
        `  **Citations:** ${formatCitationLinks(finding.source_ids, sourcesById)}`,
        '',
      );
    }
  } else {
    lines.push('No supported findings were returned.', '');
  }

  lines.push('## Key findings', '');
  for (const [index, finding] of findings.entries()) {
    lines.push(
      `${index + 1}. ${escapeMarkdown(finding.claim)}  `,
      `   **Citations:** ${formatCitationLinks(finding.source_ids, sourcesById)}`,
      '',
    );
  }

  if (comparisons.length) {
    lines.push('## Cross-source comparisons', '');
    for (const comparison of comparisons) {
      lines.push(
        `### ${escapeMarkdown(comparison.dimension)}`,
        '',
        escapeMarkdown(comparison.summary),
        '',
        `**Citations:** ${formatCitationLinks(comparison.source_ids, sourcesById)}`,
        '',
      );
    }
  }

  lines.push('## Sources', '');
  for (const source of sources) {
    lines.push(
      `- [${source.source_id}](<${encodeURI(source.url)}>) **${escapeMarkdown(source.title)}**`,
      `  ${escapeMarkdown(source.summary)}`,
      '',
    );
  }

  if (limitations.length) {
    lines.push('## Limitations', '');
    for (const limitation of limitations) {
      lines.push(`- ${escapeMarkdown(limitation)}`);
    }
    lines.push('');
  }

  if (warnings.length) {
    lines.push('## Source access notes', '');
    for (const warning of warnings) {
      lines.push(`- ${escapeMarkdown(warning.source_id)}: ${escapeMarkdown(warning.message)} (<${encodeURI(warning.url)}>)`);
    }
    lines.push('');
  }

  return lines.join('\n').trimEnd() + '\n';
}

export function createReportFilename(task, generatedAt = new Date()) {
  const taskSlug = task
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  const date = generatedAt.toISOString().slice(0, 10);

  return `webpilot-${taskSlug || 'research'}-${date}.md`;
}
