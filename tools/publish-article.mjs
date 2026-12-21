#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { makeCover } from './make-cover.mjs';
import { findPhoto } from './fetch-photo.mjs';
import { join, resolve } from 'node:path';

const repo = 'https://github.com/felmalaab/felmalaab.github.io.git';
const site = 'https://felmalaab.github.io/';
const manifest = 'tools/published-articles.json';
const homeMarker = '<!-- automated-news -->';
const validKey = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => s.replace(/[&<>"']/g, v => entities[v]);
const normalized = s => s.normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
function fail(msg) { throw new Error(msg); }
function text(v, key, max) {
  if (typeof v !== 'string' || !v.trim() || v.length > max || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v)) fail(`Invalid ${key}`);
  return v.trim();
}
function source(v) {
  const url = new URL(text(v.url, 'source URL', 2048));
  if (url.protocol !== 'https:' || url.username || url.password) fail('Use a public HTTPS source URL');
  url.hash = '';
  for (const k of Array.from(url.searchParams.keys())) if (/^utm_|^(fbclid|gclid)$/i.test(k)) url.searchParams.delete(k);
  return { name: text(v.name, 'source name', 120), url: url.href };
}
function parse(path) {
  if (statSync(path).size > 48000) fail('Article JSON exceeds 48 KB');
  const d = JSON.parse(readFileSync(path, 'utf8'));
  const key = text(d.key, 'key', 75);
  if (!validKey.test(key)) fail('Key must contain lowercase ASCII letters, numbers and hyphens');
  const date = text(d.publishedAt, 'publishedAt', 40);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(date) || !Number.isFinite(Date.parse(date)) || Date.parse(date) > Date.now() + 300000) fail('Use a valid, non-future ISO timestamp with seconds and timezone');
  if (!Array.isArray(d.paragraphs) || d.paragraphs.length < 2 || d.paragraphs.length > 12) fail('Supply 2–12 plain-text paragraphs');
  if (!Array.isArray(d.sources) || !d.sources.length || d.sources.length > 5) fail('Supply 1–5 verified sources');
  const generatedCover = d.cover === undefined;
  const cover = generatedCover ? `assets/img/news-${key}.png` : text(d.cover, 'cover', 180);
  if (!/^assets\/img\/[a-z0-9][a-z0-9-]*\.(?:svg|webp|png|jpe?g)$/.test(cover)) fail('Cover must be an existing, rights-cleared site asset inside assets/img');
  const orientation = d.orientation === undefined ? 'landscape' : text(d.orientation, 'orientation', 12);
  if (!['landscape', 'portrait'].includes(orientation)) fail('orientation must be landscape or portrait');
  let match = null;
  if (d.match !== undefined) {
    if (typeof d.match !== 'object' || d.match === null) fail('match must be an object');
    const home = text(d.match.home, 'match.home', 60);
    const away = text(d.match.away, 'match.away', 60);
    const score = d.match.score === undefined ? '' : text(d.match.score, 'match.score', 12);
    if (score && !/^[0-9]{1,2}\s*[-–]\s*[0-9]{1,2}$/.test(score)) fail('match.score must look like 2-1');
    match = { home, away, score };
  }
  let photoQueries = [];
  if (d.photoQuery !== undefined) {
    photoQueries = Array.isArray(d.photoQuery) ? d.photoQuery.map(q => text(q, 'photoQuery', 120)) : [text(d.photoQuery, 'photoQuery', 120)];
  }
  return { key, file: `news-${key}.html`, generatedCover, orientation, match, photoQueries, title: text(d.title, 'title', 165), category: text(d.category, 'category', 90), summary: text(d.summary, 'summary', 400), publishedAt: date, paragraphs: d.paragraphs.map(p => text(p, 'paragraph', 1500)), sources: d.sources.map(source), cover, coverAlt: text(d.coverAlt ?? 'غلاف توضيحي للخبر', 'coverAlt', 180) };
}
const cairo = {timeZone: 'Africa/Cairo'};
const shortDate = d => new Intl.DateTimeFormat('en-CA', { ...cairo,year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date(d));
const displayDate = d => new Intl.DateTimeFormat('ar-EG', { ...cairo,dateStyle:'long',timeStyle:'short' }).format(new Date(d));
function uniqueReplace(s, from, to) { if (s.split(from).length !== 2) fail(`Missing or duplicate template anchor: ${from}`); return s.replace(from, () => to); }
function article(template, d) {
  const main = `<main id="main">
  <div class="wrap">
    <article>
      <header class="article-head">
        <nav class="breadcrumb" aria-label="مسار التنقل"><a href="index.html">الرئيسية</a><span class="sep">/</span><a href="index.html#news">الأخبار</a></nav>
        <span class="chip">${esc(d.category)}</span>
        <h1 class="article-title">${esc(d.title)}</h1>
        <p class="article-lead">${esc(d.summary)}</p>
        <div class="meta"><span>تحرير «في الملعب»</span><span class="sep"></span><time datetime="${esc(d.publishedAt)}">${esc(displayDate(d.publishedAt))} بتوقيت القاهرة</time></div>
      </header>
      <figure class="article-cover"><img src="${d.cover}" alt="${esc(d.coverAlt)}" width="1200" height="675">${d.coverCredit ? `<figcaption style="font-size:12px;color:#7f9489;direction:ltr;text-align:left;margin-top:6px">Photo: <a href="${esc(d.coverCreditUrl)}" rel="noopener noreferrer nofollow" style="color:inherit;text-decoration:underline">${esc(d.coverCreditAuthor)}</a> · ${esc(d.coverLicense)} · Wikimedia Commons</figcaption>` : ''}</figure>
      <div class="article-layout"><div class="article-body">
        ${d.paragraphs.map(p => `<p>${esc(p)}</p>`).join('\n        ')}
        <p class="source-note"><strong>المصادر:</strong> ${d.sources.map(s => `<a href="${esc(s.url)}" rel="noopener noreferrer">${esc(s.name)}</a>`).join('، ')}</p>
      </div></div>
    </article>
  </div>
</main>`;
  if (!/<main id="main">[\s\S]*?<\/main>/.test(template)) fail('Missing main article structure');
  return template.replace(/<main id="main">[\s\S]*?<\/main>/, () => main)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(d.title)} | في الملعب</title>`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(d.summary)}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, () => `<link rel="canonical" href="${site}${d.file}">`)
    .replace(/<meta (?:property="og:[^"]*"|name="twitter:[^"]*")[^>]*>\n?/g, '')
    .replace('</head>', () => {
      const img = site + d.cover;
      const w = d.orientation === 'portrait' ? 1080 : 1200;
      const h = d.orientation === 'portrait' ? 1350 : 630;
      return `<meta property="og:site_name" content="في الملعب">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(d.title)}">
<meta property="og:description" content="${esc(d.summary)}">
<meta property="og:url" content="${site}${d.file}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="${w}">
<meta property="og:image:height" content="${h}">
<meta property="og:image:alt" content="${esc(d.coverAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(img)}">
</head>`;
    });
}
function card(d) {
  return `<a class="news-card" href="${d.file}">
              <div class="thumb"><img src="${d.cover}" alt="${esc(d.coverAlt)}" width="1200" height="675" loading="lazy"><span class="chip">${esc(d.category)}</span></div>
              <div class="body"><h3>${esc(d.title)}</h3><p>${esc(d.summary)}</p><div class="meta"><time datetime="${esc(d.publishedAt)}">${esc(displayDate(d.publishedAt))}</time></div></div>
            </a>`;
}
function git(dir, args) {
  return execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe'],env:{...process.env,GIT_TERMINAL_PROMPT:'0'}}).trim();
}
async function publish(d, check) {
  const dir = mkdtempSync(join(tmpdir(),'felmalaab-publish-'));
  try {
    git(dir,['clone','--quiet','--depth=1','--branch','main','--',repo,dir]);
    const read = p => readFileSync(join(dir,p),'utf8');
    const write = (p,s) => writeFileSync(join(dir,p),s,'utf8');
    const posts = existsSync(join(dir,manifest)) ? JSON.parse(read(manifest)) : [];
    const sitemap = read('sitemap.xml');
    const home = read('index.html');
    const seedHeadlines = Array.from(home.matchAll(/<h3>([^<]*)<\/h3>/g),m=>normalized(m[1]));
    const duplicate = posts.find(p => p.key === d.key || normalized(p.title) === normalized(d.title) || p.sources[0] === d.sources[0].url);
    if (duplicate) return {status:'duplicate',url:site+duplicate.file};
    if (existsSync(join(dir,d.file)) || sitemap.includes(`<loc>${site}${d.file}</loc>`) || seedHeadlines.includes(normalized(d.title))) fail('Looks like an existing article; nothing changed');
    if (d.generatedCover) {
      mkdirSync(join(dir, 'assets', 'img'), { recursive: true });
      let photo = null;
      for (const q of d.photoQueries) {
        photo = await findPhoto(q).catch(() => null);
        if (photo) break;
      }
      makeCover({
        title: d.title, category: d.category, match: d.match, date: d.publishedAt,
        photo: photo ? photo.file : null, photoKind: photo ? photo.kind : null, photoStyle: photo ? photo.style : null, credit: photo ? photo.credit : null
      }, join(dir, d.cover), { orientation: d.orientation });
      if (photo && photo.credit) {
        d.coverCredit = photo.credit;
        d.coverCreditUrl = photo.sourceUrl || '';
        d.coverCreditAuthor = photo.author || 'Wikimedia Commons';
        d.coverLicense = photo.license || '';
      }
    }
    if (!existsSync(join(dir,d.cover)) || !statSync(join(dir,d.cover)).isFile()) fail('Cover not found in production repository');
    const template = read('news-gila.html');
    const rendered = article(template,d);
    if (!rendered.includes(`href="${site}${d.file}"`) || !rendered.includes('assets/js/analytics.js')) fail('Generated article failed canonical or analytics check');
    const homeReady = home.includes(homeMarker) ? home : uniqueReplace(home, '<div class="news-grid">', `<div class="news-grid">\n            ${homeMarker}`);
    const homeNext = uniqueReplace(homeReady,homeMarker,`${homeMarker}\n            ${card(d)}`);
    const sitemapNext = uniqueReplace(sitemap,'</urlset>',`  <url><loc>${site}${d.file}</loc><lastmod>${shortDate(d.publishedAt)}</lastmod></url>\n</urlset>`);
    write(d.file,rendered);
    write('index.html',homeNext);
    write('sitemap.xml',sitemapNext);
    posts.push({ key:d.key,file:d.file,title:d.title,sources:d.sources.map(p=>p.url) });
    mkdirSync(join(dir,'tools'),{recursive:true});
    write(manifest,JSON.stringify(posts,null,2)+'\n');
    git(dir,['add','--',d.file,'index.html','sitemap.xml',manifest,d.cover]);
    git(dir,['diff','--cached','--check']);
    if (check) return {status:'checked',url:site+d.file};
    git(dir,['-c','user.name=في الملعب','-c','user.email=felmalaab@users.noreply.github.com','commit','--quiet','-m',`Add article: ${d.key}`]);
    const commit = git(dir,['rev-parse','HEAD']);
    git(dir,['push','origin','HEAD:refs/heads/main']);
    return {status:'pushed',url:site+d.file,commit};
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
try {
  if (!(process.argv.length === 3 || (process.argv.length === 4 && process.argv[3] === '--check'))) fail('Usage: node tools/publish-article.mjs ARTICLE.json [--check]');
  console.log(JSON.stringify(await publish(parse(resolve(process.argv[2])),process.argv[3] === '--check')));
} catch (e) {
  console.error(e.stderr ? 'Git operation failed. Verify the current remote state before retrying; the script never force-pushes.' : e.message);
  process.exitCode = 1;
}
