import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';

// Keep full-text data out of the initial page. Only published entries are searchable.
export const GET: APIRoute = async () => {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return Response.json(posts
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
    .map(({ slug, data, body }) => ({
      href: '/blog/' + slug + '/',
      title: data.title,
      description: data.description,
      tags: data.tags,
      category: data.category,
      text: body.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[`*_#>]+/g, ' ').replace(/\s+/g, ' '),
    })));
};
