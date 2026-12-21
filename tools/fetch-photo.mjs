#!/usr/bin/env node
// Finds a FREELY LICENSED image for the subject of a news item.
//
// Source: Wikimedia Commons only. Every candidate is verified through its Commons
// file page (imageinfo / extmetadata): the license must be CC0, public domain,
// CC BY or CC BY-SA. Fair use, non-free, NC and ND files are refused, and so are
// files hosted locally on Wikipedia (those are the non-free ones). The author and
// license are returned so the cover carries the attribution the license requires.
//
// When nothing free is found the caller gets null and renders the branded text card.
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const UA = 'felmalaab-news/1.0 (https://felmalaab.github.io; felmalaab@users.noreply.github.com)';
const CACHE = join(tmpdir(), 'felmalaab-photo-cache-v2.json');
const COMMONS = 'https://commons.wikimedia.org/w/api.php';
const ENWIKI = 'https://en.wikipedia.org/w/api.php';
const dir = () => (globalThis.__photoDir ||= mkdtempSync(join(tmpdir(), 'felmalaab-photo-')));

function cacheGet(q) {
  try { return JSON.parse(readFileSync(CACHE, 'utf8'))[q.toLowerCase()] || null; } catch { return null; }
}
function cacheSet(q, v) {
  let all = {};
  try { all = JSON.parse(readFileSync(CACHE, 'utf8')); } catch { /* new */ }
  all[q.toLowerCase()] = v;
  try { writeFileSync(CACHE, JSON.stringify(all, null, 1)); } catch { /* ignore */ }
}

async function getJSON(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (r.ok) return await r.json();
      last = new Error(`HTTP ${r.status}`);
      if (r.status === 404) throw last;
    } catch (e) { last = e; }
    await new Promise(res => setTimeout(res, 900 * (i + 1)));
  }
  throw last;
}

async function download(url, ext = '.jpg') {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 4000) throw new Error('image too small');
  const path = join(dir(), `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  writeFileSync(path, buf);
  if (!statSync(path).size) throw new Error('empty image');
  return path;
}

const extOf = url => {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return '.png';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return '.jpg';
  if (clean.endsWith('.webp')) return '.webp';
  return '.jpg';
};

const stripTags = s => String(s || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/\s+/g, ' ').trim();

// ---- license gate -------------------------------------------------------------
// Accepted: CC0, Public domain, CC BY n.n, CC BY-SA n.n. Everything else is out.
export function licenseOk(meta) {
  if (!meta) return false;
  const short = stripTags(meta.LicenseShortName && meta.LicenseShortName.value);
  const code = String((meta.License && meta.License.value) || '').toLowerCase();
  const terms = stripTags(meta.UsageTerms && meta.UsageTerms.value);
  const nonFree = String((meta.NonFree && meta.NonFree.value) || '').toLowerCase();
  if (nonFree === 'true') return false;
  const blob = `${short} ${terms}`;
  if (/non-?commercial|no-?deriv|fair ?use|non-?free|all rights reserved/i.test(blob)) return false;
  if (/(^|-)nc(-|$)|(^|-)nd(-|$)|nonfree|fairuse/.test(code)) return false;
  const ok = /^cc0/i.test(short)
    || /public domain/i.test(short)
    || /^pd[- ]?(self|user|art|old)?/i.test(short)
    || /^cc[ -]?by(-sa)?[ -]?[0-9]/i.test(short)
    || /^cc0/.test(code)
    || /^pd/.test(code)
    || /^cc-by(-sa)?-[0-9]/.test(code);
  return ok;
}

// "Unknown author Unknown author", "Bryan Berlin Bryan Berlin" -> one copy
function tidyAuthor(a) {
  const clean = String(a || '').replace(/\s+/g, ' ').trim();
  if (!clean) return 'Wikimedia Commons';
  const words = clean.split(' ');
  const half = Math.floor(words.length / 2);
  if (words.length % 2 === 0) {
    const left = words.slice(0, half).join(' ');
    const right = words.slice(half).join(' ');
    if (left.toLowerCase() === right.toLowerCase()) return left;
  }
  return clean.replace(/^Unknown author$/i, 'Unknown author');
}

async function commonsFileInfo(fileName) {
  const title = fileName.startsWith('File:') ? fileName : `File:${fileName}`;
  const url = `${COMMONS}?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=1600&titles=${encodeURIComponent(title)}`;
  const d = await getJSON(url);
  const pages = (d && d.query && d.query.pages) || {};
  const page = Object.values(pages)[0];
  if (!page || page.missing !== undefined || !page.imageinfo || !page.imageinfo[0]) return null;
  const info = page.imageinfo[0];
  const meta = info.extmetadata || {};
  if (!licenseOk(meta)) {
    return { rejected: true, reason: stripTags((meta.LicenseShortName && meta.LicenseShortName.value) || 'unknown license'), title: page.title };
  }
  const author = tidyAuthor(stripTags((meta.Artist && meta.Artist.value) || (meta.Credit && meta.Credit.value) || ''));
  const license = stripTags((meta.LicenseShortName && meta.LicenseShortName.value) || '');
  const mime = String(info.mime || '');
  const isVector = mime.includes('svg');
  const src = isVector ? (info.thumburl || info.url) : (info.thumburl || info.url);
  return {
    ok: true,
    fileTitle: page.title,
    url: src,
    originalUrl: info.url,
    descriptionUrl: info.descriptionurl,
    author,
    license,
    mime,
    isVector
  };
}

// ---- subject lookup -----------------------------------------------------------
const CLUB_RE = /\b(F\.?C\.?|S\.?C\.?|A\.?C\.?|CF|Club|Calcio|United|City|Town|Rovers|Wanderers|Athletic|Sporting|Deportivo|Borussia|Bayern)\b/i;

async function subjectInfo(query) {
  try {
    const s = await getJSON(`${ENWIKI}?action=query&format=json&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3`);
    const hit = ((s.query && s.query.search) || [])[0];
    if (!hit) return { title: query, description: '', kind: CLUB_RE.test(query) ? 'club' : 'person' };
    const sum = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(hit.title.replace(/ /g, '_'))}`);
    const desc = String((sum && sum.description) || '');
    const kind = /\bclub\b|\bteam\b|\bfootball club\b/i.test(desc) ? 'club'
      : /footballer|player|manager|coach|goalkeeper|forward|midfielder|defender|winger|striker/i.test(desc) ? 'person'
        : (CLUB_RE.test(query) ? 'club' : 'person');
    const title = (sum && sum.title) || hit.title;
    // the search can drift to an unrelated page; keep it only when the names overlap
    const want = tokens(query);
    const have = tokens(title);
    const overlap = want.some(w => have.some(h => h === w || h.startsWith(w) || w.startsWith(h)));
    if (!overlap) return { title: query, description: '', kind: CLUB_RE.test(query) ? 'club' : 'person' };
    return { title, description: desc, kind };
  } catch {
    return { title: query, description: '', kind: CLUB_RE.test(query) ? 'club' : 'person' };
  }
}

async function wikiLeadFile(title) {
  const d = await getJSON(`${ENWIKI}?action=query&format=json&prop=pageimages&piprop=name&titles=${encodeURIComponent(title)}`);
  const pages = (d && d.query && d.query.pages) || {};
  const page = Object.values(pages)[0];
  return (page && page.pageimage) || null;
}

function tokens(q) {
  return q.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f ]/g, ' ').split(/\s+/).filter(w => w.length > 2);
}

async function commonsSearchFile(query) {
  const d = await getJSON(`${COMMONS}?action=query&format=json&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&srlimit=10`);
  const hits = ((d.query && d.query.search) || []).map(h => h.title.replace(/^File:/, ''));
  const want = tokens(query);
  const scored = hits.map(t => {
    const lt = t.toLowerCase();
    const score = want.filter(w => lt.includes(w)).length;
    return { t, score };
  }).filter(x => x.score >= Math.max(1, Math.ceil(want.length * 0.5)))
    .sort((a, b) => b.score - a.score);
  return scored.map(x => x.t).filter(t => /\.(jpe?g|png)$/i.test(t));
}

export async function findPhoto(query, opts = {}) {
  if (!query) return null;
  const cached = cacheGet(query);
  if (cached) {
    if (cached.none) return null;
    try { return { ...cached, file: await download(cached.url, extOf(cached.url)) }; } catch { /* refetch below */ }
  }
  const subject = await subjectInfo(query);
  const kind = opts.kind || subject.kind;

  const candidates = [];
  const lead = await wikiLeadFile(subject.title).catch(() => null);
  if (lead) candidates.push(lead);
  if (kind === 'person') {
    for (const f of await commonsSearchFile(query).catch(() => [])) candidates.push(f);
  }

  for (const cand of candidates) {
    // a club needs its badge, not a stadium or a squad photo
    if (kind === 'club' && !/(logo|crest|badge|emblem|shield)/i.test(cand)) continue;
    let info;
    try { info = await commonsFileInfo(cand); } catch { continue; }
    if (!info || !info.ok) continue;
    if (kind === 'person' && info.isVector) continue; // a diagram or map, not a photo
    const style = kind === 'club' ? 'crest' : 'fill';
    const author = info.author.length > 44 ? info.author.slice(0, 42).trim() + '…' : info.author;
    const record = {
      url: info.url,
      kind,
      style,
      name: subject.title || query,
      fileTitle: info.fileTitle,
      author,
      license: info.license,
      sourceUrl: info.descriptionUrl,
      credit: `Photo: ${author} · ${info.license} · Wikimedia Commons`
    };
    try {
      const file = await download(record.url, extOf(record.url));
      cacheSet(query, record);
      return { ...record, file };
    } catch { /* next candidate */ }
  }
  cacheSet(query, { none: true, kind, name: subject.title || query });
  return null;
}

if (process.argv[2] && process.argv[1] && import.meta.url === 'file://' + resolve(process.argv[1])) {
  findPhoto(process.argv[2]).then(r => console.log(JSON.stringify(r, null, 1))).catch(e => { console.error(e.message); process.exit(1); });
}
