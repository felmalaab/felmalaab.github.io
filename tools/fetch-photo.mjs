#!/usr/bin/env node
// Finds a real image for the subject of a news item.
// Order: TheSportsDB player cutout/thumb -> Wikipedia lead image (person) ->
//        TheSportsDB team badge -> Wikipedia lead image (club).
// Results are cached on disk so a rate-limited API is not hit twice for the same subject.
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KEY = process.env.SPORTSDB_KEY || '123';
const UA = 'felmalaab-news/1.0 (https://felmalaab.github.io; felmalaab@users.noreply.github.com)';
const CACHE = join(tmpdir(), 'felmalaab-photo-cache.json');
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

async function getJSON(url, tries = 2) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (r.ok) return await r.json();
      last = new Error(`HTTP ${r.status}`);
    } catch (e) { last = e; }
    await new Promise(res => setTimeout(res, 1200));
  }
  throw last;
}

async function download(url, ext = '.png') {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 4000) throw new Error('image too small');
  const path = join(dir(), `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  writeFileSync(path, buf);
  if (!statSync(path).size) throw new Error('empty image');
  return path;
}

function extOf(url) {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return '.png';
  if (clean.endsWith('.svg')) return '.svg';
  if (clean.endsWith('.webp')) return '.webp';
  return '.jpg';
}

async function fromSportsDBPlayer(q) {
  const d = await getJSON(`https://www.thesportsdb.com/api/v1/json/${KEY}/searchplayers.php?p=${encodeURIComponent(q)}`);
  const players = (d && d.player) || [];
  const hit = players.find(p => p && p.strSport === 'Soccer' && (p.strCutout || p.strThumb));
  if (!hit) return null;
  const url = hit.strCutout || hit.strThumb;
  return { url, kind: 'player', style: 'cutout', name: hit.strPlayer || q, credit: 'TheSportsDB' };
}

async function fromSportsDBTeam(q) {
  const d = await getJSON(`https://www.thesportsdb.com/api/v1/json/${KEY}/searchteams.php?t=${encodeURIComponent(q)}`);
  const teams = (d && d.teams) || [];
  const hit = teams.find(t => t && t.strSport === 'Soccer' && t.strTeamBadge);
  if (!hit) return null;
  return { url: hit.strTeamBadge, kind: 'crest', style: 'crest', name: hit.strTeam, credit: 'TheSportsDB' };
}

async function fromWikipedia(q) {
  const d = await getJSON(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q.replace(/ /g, '_'))}`);
  if (!d || d.type === 'disambiguation') return null;
  const orig = d.originalimage && d.originalimage.source;
  const thumb = d.thumbnail && d.thumbnail.source;
  // a full-size original is best, but SVG crests only come as a rendered thumbnail
  const url = orig && !/\.svg(\?|$)/i.test(orig) ? orig : thumb;
  if (!url) return null;
  const desc = (d.description || '').toLowerCase();
  const isClub = /\bclub\b|\bteam\b/.test(desc);
  const person = !isClub && /footballer|player|manager|coach|goalkeeper|forward|midfielder|defender/.test(desc);
  return { url, kind: person ? 'player' : 'crest', style: person ? 'fill' : 'crest', name: d.title || q, credit: 'Wikipedia' };
}

const STEPS = [fromSportsDBPlayer, fromWikipedia, fromSportsDBTeam, fromWikipedia];

export async function findPhoto(query) {
  if (!query) return null;
  const cached = cacheGet(query);
  if (cached) {
    try { return { ...cached, file: await download(cached.url, extOf(cached.url)) }; } catch { /* refetch */ }
  }
  for (const step of STEPS) {
    try {
      const found = await step(query);
      if (!found || !found.url) continue;
      const ext = extOf(found.url);
      if (!['.png', '.jpg', '.svg', '.webp'].includes(ext)) continue;
      const file = await download(found.url, ext);
      cacheSet(query, { url: found.url, kind: found.kind, style: found.style, name: found.name, credit: found.credit });
      return { file, kind: found.kind, style: found.style, name: found.name, credit: found.credit, sourceUrl: found.url };
    } catch { /* next source */ }
  }
  return null;
}

if (process.argv[2]) {
  findPhoto(process.argv[2]).then(r => console.log(JSON.stringify(r, null, 1))).catch(e => { console.error(e.message); process.exit(1); });
}
