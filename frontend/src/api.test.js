import assert from 'node:assert/strict';
import test from 'node:test';

import { checkApiHealth, searchWeb } from './api.js';

async function withFetch(mockFetch, callback) {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = mockFetch;
  try {
    await callback();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test('preserves useful backend details for failed API requests', async () => {
  await withFetch(async () => ({
    ok: false,
    status: 503,
    json: async () => ({ detail: 'Gemini is temporarily unavailable.' }),
  }), async () => {
    await assert.rejects(searchWeb('aviation'), /Gemini is temporarily unavailable/);
  });
});

test('explains when the backend cannot be reached', async () => {
  await withFetch(async () => {
    throw new TypeError('fetch failed');
  }, async () => {
    await assert.rejects(checkApiHealth(), /Could not connect to the WebPilot backend/);
  });
});

test('reports a non-JSON backend response explicitly', async () => {
  await withFetch(async () => ({
    ok: false,
    status: 502,
    json: async () => {
      throw new SyntaxError('invalid JSON');
    },
  }), async () => {
    await assert.rejects(checkApiHealth(), /non-JSON error \(502\)/);
  });
});
