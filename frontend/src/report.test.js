import assert from 'node:assert/strict';
import test from 'node:test';

import { createReportFilename, createResearchReport } from './report.js';

const researchData = {
  task: 'Compare solar panels',
  findings: [
    { claim: 'Panel efficiency varies by model.', source_ids: ['S1', 'S2'] },
    { claim: 'Installation costs depend on location.', source_ids: ['S1'] },
  ],
  comparisons: [
    {
      dimension: 'Efficiency',
      summary: 'The sources report different efficiency ranges.',
      source_ids: ['S1', 'S2'],
    },
  ],
  sources: [
    {
      source_id: 'S1',
      title: 'Solar guide',
      url: 'https://example.com/solar-guide',
      summary: 'An overview of solar panel options.',
    },
    {
      source_id: 'S2',
      title: 'Efficiency study',
      url: 'https://example.com/study',
      summary: 'A comparison of panel efficiency.',
    },
  ],
  limitations: ['Only two sources were readable.'],
  warnings: [{ source_id: 'S3', url: 'https://example.com/blocked', message: 'Page could not be read.' }],
};

test('creates a report with linked citations and research context', () => {
  const report = createResearchReport(researchData, new Date('2026-12-03T00:00:00.000Z'));

  assert.match(report, /^# Research report: Compare solar panels/m);
  assert.match(report, /\*\*Generated:\*\* 2026-12-03/);
  assert.match(report, /\[S1\]\(<https:\/\/example\.com\/solar-guide>\)/);
  assert.match(report, /## Cross-source comparisons/);
  assert.match(report, /## Limitations/);
  assert.match(report, /## Source access notes/);
});

test('creates a safe dated filename from the research task', () => {
  const filename = createReportFilename(
    'Compare solar panels!',
    new Date('2026-12-03T00:00:00.000Z'),
  );

  assert.equal(filename, 'webpilot-compare-solar-panels-2026-12-03.md');
});
