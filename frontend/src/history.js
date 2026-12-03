export const RESEARCH_HISTORY_KEY = 'webpilot.research-history.v1';
export const MAX_HISTORY_ITEMS = 20;

export function loadResearchHistory(storage) {
  try {
    const saved = (storage ?? window.localStorage).getItem(RESEARCH_HISTORY_KEY);
    if (!saved) return { entries: [], error: '' };

    const parsed = JSON.parse(saved);
    const validEntries = Array.isArray(parsed)
      && parsed.every((entry) => (
        typeof entry?.task === 'string'
        && entry.task.trim().length > 0
        && typeof entry.completedAt === 'string'
        && !Number.isNaN(Date.parse(entry.completedAt))
      ));

    if (!validEntries) {
      return {
        entries: [],
        error: 'Saved task history is invalid. Clear it to start a new history.',
      };
    }

    return { entries: parsed.slice(0, MAX_HISTORY_ITEMS), error: '' };
  } catch {
    return {
      entries: [],
      error: 'Could not read saved task history. Browser storage may be unavailable.',
    };
  }
}

export function addResearchTask(entries, task, completedAt = new Date()) {
  const normalizedTask = task.trim();
  if (!normalizedTask) return entries;

  const taskKey = normalizedTask.toLowerCase();
  const nextEntries = [
    { task: normalizedTask, completedAt: completedAt.toISOString() },
    ...entries.filter((entry) => entry.task.trim().toLowerCase() !== taskKey),
  ];

  return nextEntries.slice(0, MAX_HISTORY_ITEMS);
}

export function saveResearchHistory(entries, storage) {
  try {
    (storage ?? window.localStorage).setItem(RESEARCH_HISTORY_KEY, JSON.stringify(entries));
  } catch {
    throw new Error('Could not save task history. Browser storage may be unavailable.');
  }
}

export function clearResearchHistory(storage) {
  try {
    (storage ?? window.localStorage).removeItem(RESEARCH_HISTORY_KEY);
  } catch {
    throw new Error('Could not clear task history. Browser storage may be unavailable.');
  }
}
