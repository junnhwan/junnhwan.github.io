import type { CollectionEntry } from 'astro:content';

export function calculateReadingTime(post: CollectionEntry<'blog'>): number {
  // Count the visible label of a link, not its URL or image path. Each HTML
  // entity represents a single character in the rendered article.
  const text = post.rendered?.html
    ?.replace(/<[^>]*>/g, '')
    .replace(/&(?:\w+|#\d+|#x[\da-f]+);/gi, 'x')
    ?? post.body.replace(/!\[[^\]]*\]\([^)]+\)/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  return Math.max(1, Math.ceil(text.replace(/\s+/g, '').length / 300));
}

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date).replace(/\//g, '-');
}
