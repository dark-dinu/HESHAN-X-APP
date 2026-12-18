export type HistoryItem = { url: string; title: string; platform: string; ext: string; thumb?: string; at: number }

const KEY = 'heshan_ofc_history_v1'
const MAX = 20

export function getHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return []
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list.slice(0, MAX) : []
  } catch {
    return []
  }
}

export function addHistory(item: Omit<HistoryItem, 'at'>): HistoryItem[] {
  const next = [{ ...item, at: Date.now() }, ...getHistory().filter((h) => h.url !== item.url)].slice(0, MAX)
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch {}
  return next
}

export function clearHistory() {
  try { localStorage.removeItem(KEY) } catch {}
}
