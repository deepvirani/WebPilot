import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addResearchTask,
  clearResearchHistory,
  loadResearchHistory,
  MAX_HISTORY_ITEMS,
  RESEARCH_HISTORY_KEY,
  saveResearchHistory,
} from './history.js';

function createStorage(initialValue = null) {
  let value = initialValue;
  return {
    getItem: () => value,
    setItem: (key, nextValue) => {
      assert.equal(key, RESEARCH_HISTORY_KEY);
      value = nextValue;
    },
    removeItem: (key) => {
      assert.equal(key, RESEARCH_HISTORY_KEY);
      value = null;
    },
    read: () => value,
  };
}

test('records only the latest 20 tasks and moves duplicate tasks to the top', () => {
  const entries = Array.from({ length: MAX_HISTORY_ITEMS }, (_, index) => ({
    task: `Task ${index}`,
    completedAt: new Date(index).toISOString(),
  }));
  const date = new Date('2026-12-03T00:00:00.000Z');

  const updated = addResearchTask(entries, 'Task new', date);

  assert.equal(updated.length, MAX_HISTORY_ITEMS);
  assert.equal(updated[0].task, 'Task new');
  assert.equal(updated[0].completedAt, date.toISOString());
  assert.equal(updated.some((entry) => entry.task === 'Task 19'), false);

  const duplicate = addResearchTask(updated, ' task 4 ', date);
  assert.equal(duplicate[0].task, 'task 4');
  assert.equal(duplicate.filter((entry) => entry.task.toLowerCase() === 'task 4').length, 1);
});

test('loads, saves, and clears task-only history from browser storage', () => {
  const storage = createStorage();
  const entries = addResearchTask([], 'Compare solar panels', new Date('2026-12-03T00:00:00.000Z'));

  saveResearchHistory(entries, storage);
  assert.deepEqual(loadResearchHistory(storage), { entries, error: '' });
  clearResearchHistory(storage);
  assert.deepEqual(loadResearchHistory(storage), { entries: [], error: '' });
});

test('reports malformed saved history instead of silently discarding it', () => {
  const storage = createStorage('{not json');

  assert.match(loadResearchHistory(storage).error, /Could not read saved task history/);
});
