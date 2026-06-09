export interface DropRecord {
  id: string;
  lyric: string;
  title: string;
  artist: string;
  obscurityScore: number;
  obscurityLabel: string;
  embedUrl: string;
  droppedAt: number;
}

const KEY = "dropit-history";
const MAX = 30;

export function getHistory(): DropRecord[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}

export function saveDrop(record: Omit<DropRecord, "id" | "droppedAt">) {
  const history = getHistory();
  history.unshift({ ...record, id: crypto.randomUUID(), droppedAt: Date.now() });
  if (history.length > MAX) history.splice(MAX);
  localStorage.setItem(KEY, JSON.stringify(history));
}

export function clearHistory() {
  localStorage.removeItem(KEY);
}
