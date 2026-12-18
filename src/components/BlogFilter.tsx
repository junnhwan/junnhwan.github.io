import { formatDate } from '../utils/readingTime';

interface Post {
  slug: string;
  data: { title: string; pubDate: Date; category: string; tags: string[] };
}
type Facet = 'tag' | 'category';

export function groupPosts(posts: Post[], by: Facet) {
  const groups = new Map<string, Post[]>();
  for (const post of posts) {
    const values = by === 'tag' ? post.data.tags : [post.data.category || 'Tech'];
    for (const name of new Set(values)) {
      const group = groups.get(name);
      if (group) group.push(post);
      else groups.set(name, [post]);
    }
  }
  return Array.from(groups).sort((a, b) => b[1].length - a[1].length);
}

export function BlogFilter({ posts, by }: { posts: Post[]; by: Facet }) {
  const groups = groupPosts(posts, by);
  const label = by === 'tag' ? '标签' : '分类';
  const groupId = (name: string) => by + '-' + name.replace(/\s+/g, '-');
  return (
    <div className="taxonomy">
      <div className="list-title">
        <h2>全部{label} <small>{groups.length}</small></h2>
        <a className="back" href={by === 'tag' ? '/categories/' : '/tags/'}>
          {by === 'tag' ? '按分类浏览' : '按标签浏览'}
        </a>
      </div>
      <nav className="topics" aria-label={label + '索引'}>
        {groups.map(([name, entries]) => (
          <a key={name} href={'#' + encodeURIComponent(groupId(name))}>{name}<small>{entries.length}</small></a>
        ))}
      </nav>
      {groups.map(([name, entries]) => (
        <section key={name} id={groupId(name)}>
          <div className="list-title">
            <h2>
              <a href={'/blog/?' + by + '=' + encodeURIComponent(name)}>
                {by === 'tag' && '# '}{name} <small>{entries.length}</small>
              </a>
            </h2>
            <a className="back" href="#directory">回到索引</a>
          </div>
          <div className="post-list">
            {entries.map(({ slug, data }) => {
              const date = formatDate(data.pubDate);
              return (
                <a key={slug} href={'/blog/' + slug + '/'} className="log">
                  <time dateTime={date}>{date.replaceAll('-', '.')}</time>
                  <h3>{data.title}</h3>
                </a>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
