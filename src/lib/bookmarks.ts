const key = 'junnhwan.bookmarks';
let volatile: Set<string> | undefined;

export function getBookmarks(): Set<string> {
  if (volatile) return new Set(volatile);
  try {
    const slugs: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    if (Array.isArray(slugs)) return new Set(slugs.filter(slug => typeof slug === 'string'));
  } catch { /* Storage can be blocked by the browser. */ }
  return new Set();
}

export function toggleBookmark(slug: string): boolean {
  const saved = getBookmarks();
  if (!saved.delete(slug)) saved.add(slug);
  try {
    localStorage.setItem(key, JSON.stringify([...saved]));
    volatile = undefined;
  } catch {
    volatile = saved;
  }
  return saved.has(slug);
}
