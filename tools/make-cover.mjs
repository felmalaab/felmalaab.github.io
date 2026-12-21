#!/usr/bin/env node
// Builds the cover image for one article: brand frame + headline + (real photo of the subject).
// Rendering is local (headless Chrome); the photo comes from fetch-photo.mjs.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH, 'google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser',
  '/usr/bin/google-chrome', '/usr/bin/chromium'
].filter(Boolean);

function chromeBin() {
  for (const c of CHROME_CANDIDATES) {
    try { execFileSync(c, ['--version'], { stdio: 'ignore' }); return c; } catch { /* next */ }
  }
  return null;
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function cairoDate(d) {
  const when = d ? new Date(d) : new Date();
  return new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
    .format(Number.isNaN(when.getTime()) ? new Date() : when);
}

export function html(a, w, h, photoFile) {
  const portrait = h > w;
  const hasPhoto = Boolean(photoFile);
  const m = a.match && a.match.home && a.match.away ? a.match : null;
  const score = m && m.score ? String(m.score).trim() : '';
  const scoreline = m
    ? `<div class="scoreline"><span class="team">${esc(m.home)}</span><span class="sc">${esc(score || 'ضد')}</span><span class="team">${esc(m.away)}</span></div>`
    : '';
  const headSize = hasPhoto ? (portrait ? 52 : 40) : (m ? (portrait ? 40 : 33) : (portrait ? 60 : 52));
  const clamp = hasPhoto ? (portrait ? 4 : 3) : (m ? 2 : 3);
  const photoUrl = photoFile ? 'file://' + photoFile : '';
  const maskDir = portrait ? 'to bottom, #000 55%, transparent 100%' : 'to right, #000 62%, transparent 100%';
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${w}px;height:${h}px;overflow:hidden}
  body{font-family:'Noto Sans Arabic','Noto Naskh Arabic',sans-serif;background:#04140d;color:#e9f5ee}
  .card{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:
    radial-gradient(120% 90% at 88% 4%, rgba(52,208,125,.30) 0%, rgba(52,208,125,0) 55%),
    radial-gradient(90% 70% at 0% 100%, rgba(52,208,125,.16) 0%, rgba(52,208,125,0) 60%),
    linear-gradient(160deg,#0b2318 0%,#04140d 62%,#020a07 100%)}
  .pitch{position:absolute;left:-6%;right:-6%;bottom:-16%;height:52%;opacity:.13}
  .pitch svg{width:100%;height:100%}
  .glow{position:absolute;${portrait ? 'left:50%;top:34%;transform:translate(-50%,-50%);width:760px;height:760px' : 'left:22%;top:52%;transform:translate(-50%,-50%);width:720px;height:720px'};
    border-radius:50%;background:radial-gradient(circle, rgba(52,208,125,.38) 0%, rgba(52,208,125,.10) 45%, rgba(52,208,125,0) 70%)}
  .photo{position:absolute;${portrait ? 'left:0;right:0;top:0;height:58%;display:flex;align-items:flex-end;justify-content:center' : 'left:0;top:0;bottom:0;width:46%;display:flex;align-items:flex-end;justify-content:center'}}
  .photo img{${portrait ? 'max-height:100%;max-width:86%' : 'max-height:96%;max-width:94%'};object-fit:contain;object-position:bottom center;
    filter:drop-shadow(0 18px 34px rgba(0,0,0,.55))}
  .photo.crest{align-items:center}
  .photo.crest img{max-height:${portrait ? '44%' : '56%'};max-width:${portrait ? '62%' : '74%'};object-position:center}
  .photo.fill img{width:100%;height:100%;max-height:none;max-width:100%;object-fit:cover;object-position:center top;
    -webkit-mask-image:linear-gradient(${maskDir});
    mask-image:linear-gradient(${maskDir})}
  .fade{position:absolute;${portrait ? 'left:0;right:0;top:0;height:58%' : 'left:0;top:0;bottom:0;width:46%'};
    background:linear-gradient(${portrait ? 'to bottom, rgba(4,20,13,0) 55%, rgba(4,20,13,.92) 100%' : 'to right, rgba(4,20,13,0) 60%, rgba(4,20,13,.95) 100%'})}
  .text{position:absolute;z-index:3;${portrait ? 'left:0;right:0;bottom:0;top:52%;padding:0 62px 54px' : 'right:0;top:0;bottom:0;left:44%;padding:50px 56px 46px 24px'};
    display:flex;flex-direction:column;justify-content:${portrait ? 'flex-start' : 'space-between'}}
  .top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex:0 0 auto}
  .brand{display:flex;align-items:center;gap:12px}
  .mark{width:${portrait ? 64 : 54}px;height:${portrait ? 64 : 54}px;border-radius:50%;border:2px solid #34d07d;display:flex;align-items:center;justify-content:center;background:rgba(52,208,125,.10);flex:0 0 auto}
  .mark svg{width:64%;height:64%}
  .brand-name{font-weight:900;font-size:${portrait ? 34 : 29}px}
  .brand-sub{font-size:${portrait ? 19 : 15}px;color:#8fa79c;margin-top:2px}
  .chip{background:rgba(52,208,125,.14);border:1px solid rgba(52,208,125,.55);color:#a9f3cd;font-weight:700;
    font-size:${portrait ? 23 : 19}px;padding:${portrait ? '8px 18px' : '6px 15px'};border-radius:999px;white-space:nowrap;flex:0 0 auto}
  .mid{display:flex;flex-direction:column;gap:${portrait ? 20 : 14}px;justify-content:center;flex:1 1 auto;min-height:0}
  .scoreline{display:flex;align-items:center;gap:${portrait ? 24 : 16}px;flex:0 0 auto}
  .scoreline .team{font-weight:800;font-size:${portrait ? 34 : 24}px;color:#e9f5ee;line-height:1.2}
  .scoreline .sc{font-weight:900;font-size:${portrait ? 60 : 44}px;line-height:1;color:#34d07d;white-space:nowrap}
  h1{font-weight:900;font-size:${headSize}px;line-height:1.3;color:#f7fdf9;flex:0 0 auto;
     display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${clamp};overflow:hidden;text-shadow:0 2px 18px rgba(0,0,0,.5)}
  .bot{display:flex;align-items:center;justify-content:space-between;gap:12px;border-top:2px solid rgba(52,208,125,.35);padding-top:${portrait ? 18 : 13}px;flex:0 0 auto}
  .date{color:#a9f3cd;font-size:${portrait ? 23 : 18}px;font-weight:700}
  .dom{color:#6f857b;font-size:${portrait ? 19 : 15}px;font-weight:700;direction:ltr}
  .credit{position:absolute;z-index:5;${portrait ? 'left:56px;top:59.5%' : 'left:14px;bottom:10px'};color:#cfe4d9;font-size:${portrait ? 17 : 13}px;direction:ltr;line-height:1.35;
    background:rgba(2,10,7,.6);padding:4px 9px;border-radius:6px;max-width:${portrait ? '74%' : '44%'};white-space:normal;overflow:hidden}
</style></head><body><div class="card">
  <div class="pitch"><svg viewBox="0 0 1200 420" preserveAspectRatio="none" fill="none" stroke="#a7eac9" stroke-width="2"><rect x="60" y="30" width="1080" height="360" rx="6"/><line x1="600" y1="30" x2="600" y2="390"/><circle cx="600" cy="210" r="80"/><rect x="60" y="120" width="150" height="180"/><rect x="990" y="120" width="150" height="180"/></svg></div>
  ${hasPhoto ? `<div class="glow"></div><div class="photo ${a.photoStyle || (a.photoKind === 'crest' ? 'crest' : 'cutout')}"><img src="${photoUrl}"></div>${(a.photoStyle === 'fill') ? '' : '<div class="fade"></div>'}` : ''}
  <div class="text">
    <div class="top">
      <div class="brand"><div class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="#34d07d" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 7.2l3.4 2.5-1.3 4h-4.2l-1.3-4z"/><path d="M12 3v4.2M4.4 9.6l3.5 2.5M19.6 9.6l-3.5 2.5M8 19.2l1.9-3.5M16 19.2l-1.9-3.5"/></svg></div>
        <div><div class="brand-name">في الملعب</div><div class="brand-sub">كرة القدم · نتائج وأخبار</div></div></div>
      <div class="chip">${esc(a.category || 'كرة القدم')}</div>
    </div>
    <div class="mid">${scoreline}<h1>${esc(a.title)}</h1></div>
    <div class="bot"><div class="date">${esc(cairoDate(a.date))}</div><div class="dom">felmalaab.github.io</div></div>
  </div>
  ${a.credit ? `<div class="credit">${esc(a.credit)}</div>` : ''}
</div></body></html>`;
}

export function makeCover(article, outPath, opts = {}) {
  const portrait = opts.orientation === 'portrait' || article.orientation === 'portrait';
  const w = portrait ? 1080 : 1200;
  const h = portrait ? 1350 : 630;
  const chrome = chromeBin();
  if (!chrome) throw new Error('No Chrome/Chromium binary found for cover rendering');
  const dir = mkdtempSync(join(tmpdir(), 'felmalaab-cover-'));
  try {
    const htmlPath = join(dir, 'cover.html');
    const markup = html(article, w, h, article.photo);
    writeFileSync(htmlPath, markup, 'utf8');
    if (process.env.COVER_DEBUG) writeFileSync(outPath + '.html', markup, 'utf8');
    execFileSync(chrome, [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
      '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--default-background-color=00000000',
      `--user-data-dir=${join(dir, 'profile')}`, '--virtual-time-budget=4000',
      `--screenshot=${outPath}`, 'file://' + htmlPath
    ], { stdio: ['ignore', 'ignore', 'pipe'], timeout: 60000 });
    if (!existsSync(outPath) || statSync(outPath).size < 5000) throw new Error('Cover render produced no usable image');
    return { path: outPath, width: w, height: h };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

if (process.argv[1] && import.meta.url === 'file://' + resolve(process.argv[1])) {
  const [jsonPath, outPath] = process.argv.slice(2);
  if (!jsonPath || !outPath) { console.error('Usage: node tools/make-cover.mjs ARTICLE.json OUT.png [--portrait]'); process.exit(1); }
  const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
  console.log(JSON.stringify(makeCover(data, outPath, { orientation: process.argv.includes('--portrait') ? 'portrait' : 'landscape' })));
}
