import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://kayufish.link');
  const posts = await getCollection('blog');
  const archives = await getCollection('archives', ({ data }) => data.project === 'rememorial' && !data.placeholder);

  const urls = [
    { path: '/', lastmod: undefined as string | undefined },
    { path: '/about/', lastmod: undefined },
    { path: '/character/', lastmod: undefined },
    { path: '/blog/', lastmod: undefined },
    { path: '/project/rememorial/', lastmod: undefined },
    ...posts.map(post => ({ path: `/blog/${post.id}/`, lastmod: post.data.pubDate.toISOString() })),
    ...archives.map(archive => ({ path: `/project/rememorial/archive/${archive.id}/`, lastmod: undefined })),
  ];

  const body = urls.map(({ path, lastmod }) => [
    '  <url>',
    `    <loc>${new URL(path, base).href}</loc>`,
    ...(lastmod ? [`    <lastmod>${lastmod}</lastmod>`] : []),
    '  </url>',
  ].join('\n')).join('\n');

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};