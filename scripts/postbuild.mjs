import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';

// GitHub Pages 等纯静态托管：404.html 回退到 SPA 入口，.nojekyll 跳过 Jekyll 处理
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));
writeFileSync(join(dist, '.nojekyll'), '');

const readJson = (name) =>
  JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'));

const meta = readJson('meta');
const eras = readJson('eras');
const dynasties = readJson('dynasties');
const regimes = readJson('regimes');
const siteUrl = (process.env.SITE_URL ?? '').trim().replace(/\/+$/, '');

const escapeXml = (s) =>
  s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

if (siteUrl) {
  const urls = [];
  const add = (path, priority, changefreq = 'monthly') =>
    urls.push({ loc: `${siteUrl}${path}`, priority, changefreq });
  add('/', '1.0', 'weekly');
  add('/browse', '0.8', 'weekly');
  add('/search', '0.8', 'weekly');
  add('/ganzhi', '0.8', 'weekly');
  add('/about', '0.3', 'yearly');
  for (const range of meta.coveredRanges) {
    for (let year = range.startYear; year <= range.endYear; year++) {
      if (year !== 0) add(`/year/${year}`, '0.6');
    }
  }
  for (const era of eras) add(`/era/${era.id}`, '0.6');
  for (const dynasty of dynasties) add(`/dynasty/${dynasty.id}`, '0.4');
  for (const regime of regimes) add(`/regime/${regime.id}`, '0.4');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url><loc>${escapeXml(u.loc)}</loc><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    )
    .join('\n')}\n</urlset>\n`;
  writeFileSync(join(dist, 'sitemap.xml'), xml);
  writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
  console.log(`postbuild: 404.html / .nojekyll / sitemap.xml (${urls.length} urls) / robots.txt（${siteUrl}）`);
} else {
  writeFileSync(join(dist, 'robots.txt'), 'User-agent: *\nAllow: /\n');
  console.log('postbuild: 404.html / .nojekyll / robots.txt（未设置 SITE_URL，跳过 sitemap.xml）');
}
