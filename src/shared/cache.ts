// Cache dữ liệu trong bộ nhớ. Dùng globalThis để hook của admin và route của website
// (hai bundle khác nhau trong cùng tiến trình) nhìn thấy cùng một cache.
type Entry = { at: number; value: Promise<unknown> }
const store: Map<string, Entry> = ((globalThis as any).__sdxCache ??= new Map())

// TTL ngắn để bài "hẹn giờ đăng" tự xuất hiện mà không cần thao tác gì.
const TTL = 60_000

export function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key)
  if (hit && Date.now() - hit.at < TTL) return hit.value as Promise<T>
  const value = load()
  store.set(key, { at: Date.now(), value })
  value.catch(() => store.delete(key))
  return value
}

export const clearCache = () => store.clear()
