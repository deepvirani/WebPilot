const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api';

async function requestJson(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch (error) {
    const reason = error instanceof Error ? ` ${error.message}` : '';
    throw new Error(`Could not connect to the WebPilot backend.${reason}`);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    const description = response.ok
      ? 'The backend returned an invalid response.'
      : `The backend returned a non-JSON error (${response.status}).`;
    throw new Error(description);
  }

  if (!response.ok) {
    const detail = typeof data?.detail === 'string'
      ? data.detail
      : Array.isArray(data?.detail)
        ? data.detail.map((issue) => issue?.msg).filter(Boolean).join('; ')
        : '';
    throw new Error(detail || `WebPilot API request failed (${response.status}).`);
  }

  return data;
}

function postJson(path, body) {
  return requestJson(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
}

export function checkApiHealth() {
  return requestJson('/health');
}

export function searchWeb(query) {
  return postJson('/search', { query });
}

export function readPage(url) {
  return postJson('/browse', { url });
}

export function planResearch(task) {
  return postJson('/plan', { task });
}

export function runResearch(task, plan) {
  const body = plan ? { task, plan } : { task };
  return postJson('/research', body);
}
