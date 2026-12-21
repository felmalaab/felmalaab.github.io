#!/usr/bin/env node
// Finds a real photo for the subject of a news item.
// Order: TheSportsDB player cutout/thumb -> TheSportsDB team badge -> Wikimedia Commons file.
import { mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KEY = process.env.SPORTSDB_KEY || '123';
const UA = 'felmalaab-news/1.0 (https://felmalaab.github.io; felmalaab@users.noreply.github.com)';
const dir = () => (globalThis.__photoDir ||= mkdtempSync(join(tmpdir(), 'felmalaab-photo-')));

async function getJSON(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  return r.json();
}

async function download(url, ext = '.png') {
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status} for ${url}`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 4000) throw new Error('image too small');
  const path = join(dir(), `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  writeFileSync(path, buf);
  if (!statSync(path).size) throw new Error('empty image');
  return path;
}

export async function findPhoto(query) {
  if (!query) return null;
  const q = encodeURIComponent(query.trim());
  try {
    const d = await getJSON(`https://www.thesportsdb.com/api/v1/json/${KEY}/searchplayers.php?p=${q}`);
    const players = (d && d.player) || [];
    const hit = players.find(p => p && p.strSport === 'Soccer') || players[0];
    if (hit) {
      const url = hit.strCutout || hit.strThumb;
      if (url) {
        const file = await download(url, url.endsWith('.png') ? '.png' : '.jpg');
        return { file, kind: 'player', name: hit.strPlayer || query, team: hit.strTeam || '', credit: 'TheSportsDB', sourceUrl: url };
      }
    }
  } catch { /* next */ }
  try {
    const d = await getJSON(`https://www.thesportsdb.com/api/v1/json/${KEY}/searchteams.php?t=${q}`);
    const teams = (d && d.teams) || [];
    const hit = teams.find(t => t && t.strSport === 'Soccer') || teams[0];
    if (hit && hit.strTeamBadge) {
      const file = await download(hit.strTeamBadge, '.png');
      return { file, kind: 'team', name: hit.strTeam, team: hit.strTeam, credit: 'TheSportsDB', sourceUrl: hit.strTeamBadge };
    }
  } catch { /* next */ }
  try {
    const d = await getJSON(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrsearch=${q}&gsrlimit=6&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900`);
    const pages = Object.values((d.query && d.query.pages) || {});
    for (const p of pages) {
      const ii = (p.imageinfo || [])[0];
      if (!ii) continue;
      const url = ii.thumburl || ii.url;
      if (!url || !/\.(jpe?g|png)(\?|$)/i.test(url)) continue;
      const meta = ii.extmetadata || {};
      const license = (meta.LicenseShortName && meta.LicenseShortName.value) || '';
      const artist = ((meta.Artist && meta.Artist.value) || '').replace(/<[^>]+>/g, '').trim();
      const file = await download(url, '.jpg');
      return { file, kind: 'commons', name: query, team: '', credit: [artist, license, 'Wikimedia Commons'].filter(Boolean).join(' · '), sourceUrl: url };
    }
  } catch { /* next */ }
  return null;
}

if (process.argv[2]) {
  findPhoto(process.argv[2]).then(r => console.log(JSON.stringify(r, null, 1))).catch(e => { console.error(e.message); process.exit(1); });
}
