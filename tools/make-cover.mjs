#!/usr/bin/env node
// Generates a branded cover card (PNG) for one article using headless Chrome.
// Dependency-free: node builtins + a local Chrome/Chromium binary.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'google-chrome',
  'google-chrome-stable',
  'chromium',
  'chromium-browser',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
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
  return new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(Number.isNaN(when.getTime()) ? new Date() : when);
}

function html(a, w, h) {
  const portrait = h > w;
  const m = a.match && a.match.home && a.match.away ? a.match : null;
  const score = m && m.score ? String(m.score).trim() : '';
  const scoreline = m
    ? `<div class="scoreline"><span class="team">${esc(m.home)}</span><span class="score">${esc(score || 'ضد')}</span><span class="team">${esc(m.away)}</span></div>`
    : '';
  const headSize = m ? (portrait ? 40 : 33) : (portrait ? 60 : 52);
  const clamp = m ? 2 : 3;
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{width:${w}px;height:${h}px;overflow:hidden}
  body{font-family:'Noto Sans Arabic','Noto Naskh Arabic',sans-serif;background:#04140d;color:#e9f5ee}
  .card{position:relative;width:${w}px;height:${h}px;padding:${portrait ? 64 : 50}px ${portrait ? 60 : 62}px;display:flex;flex-direction:column;background:
    radial-gradient(120% 90% at 88% 4%, rgba(52,208,125,.30) 0%, rgba(52,208,125,0) 55%),
    radial-gradient(90% 70% at 0% 100%, rgba(52,208,125,.16) 0%, rgba(52,208,125,0) 60%),
    linear-gradient(160deg,#0b2318 0%,#04140d 62%,#020a07 100%);overflow:hidden}
  .pitch{position:absolute;left:-6%;right:-6%;bottom:-16%;height:52%;opacity:.16}
  .pitch svg{width:100%;height:100%}
  .top{display:flex;align-items:center;justify-content:space-between;position:relative;z-index:2;flex:0 0 auto}
  .brand{display:flex;align-items:center;gap:14px}
  .mark{width:${portrait ? 70 : 58}px;height:${portrait ? 70 : 58}px;border-radius:50%;border:2px solid #34d07d;display:flex;align-items:center;justify-content:center;background:rgba(52,208,125,.10);flex:0 0 auto}
  .mark svg{width:64%;height:64%}
  .brand-name{font-weight:900;font-size:${portrait ? 36 : 31}px}
  .brand-sub{font-size:${portrait ? 20 : 16}px;color:#8fa79c;margin-top:2px}
  .chip{background:rgba(52,208,125,.14);border:1px solid rgba(52,208,125,.55);color:#a9f3cd;font-weight:700;
    font-size:${portrait ? 24 : 20}px;padding:${portrait ? '9px 20px' : '7px 16px'};border-radius:999px;white-space:nowrap}
  .mid{position:relative;z-index:2;display:flex;flex-direction:column;justify-content:center;gap:${portrait ? 30 : 22}px;flex:1 1 auto;min-height:0;overflow:hidden}
  .scoreline{display:flex;align-items:center;justify-content:center;gap:${portrait ? 30 : 26}px;flex:0 0 auto}
  .scoreline .team{font-weight:800;font-size:${portrait ? 44 : 38}px;color:#e9f5ee;max-width:${portrait ? 330 : 330}px;text-align:center;line-height:1.2}
  .scoreline .score{font-weight:900;font-size:${portrait ? 116 : 92}px;line-height:1;color:#34d07d;letter-spacing:1px;text-shadow:0 0 44px rgba(52,208,125,.35);white-space:nowrap}
  h1{font-weight:900;font-size:${headSize}px;line-height:1.32;color:#f2fbf6;flex:0 0 auto;
     display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${clamp};overflow:hidden}
  .bot{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;border-top:2px solid rgba(52,208,125,.35);padding-top:${portrait ? 20 : 15}px;flex:0 0 auto;margin-top:${portrait ? 26 : 18}px}
  .date{color:#a9f3cd;font-size:${portrait ? 24 : 19}px;font-weight:700}
  .dom{color:#6f857b;font-size:${portrait ? 20 : 16}px;font-weight:700;direction:ltr}
</style></head><body><div class="card">
  <div class="pitch"><svg viewBox="0 0 1200 420" preserveAspectRatio="none" fill="none" stroke="#a7eac9" stroke-width="2"><rect x="60" y="30" width="1080" height="360" rx="6"/><line x1="600" y1="30" x2="600" y2="390"/><circle cx="600" cy="210" r="80"/><rect x="60" y="120" width="150" height="180"/><rect x="990" y="120" width="150" height="180"/></svg></div>
  <div class="top">
    <div class="brand"><div class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="#34d07d" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 7.2l3.4 2.5-1.3 4h-4.2l-1.3-4z"/><path d="M12 3v4.2M4.4 9.6l3.5 2.5M19.6 9.6l-3.5 2.5M8 19.2l1.9-3.5M16 19.2l-1.9-3.5"/></svg></div>
      <div><div class="brand-name">في الملعب</div><div class="brand-sub">كرة القدم · نتائج وأخبار</div></div></div>
    <div class="chip">${esc(a.category || 'كرة القدم')}</div>
  </div>
  <div class="mid">${scoreline}<h1>${esc(a.title)}</h1></div>
  <div class="bot"><div class="date">${esc(cairoDate(a.date))}</div><div class="dom">felmalaab.github.io</div></div>
</div>
</body></html>`;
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
    writeFileSync(htmlPath, html(article, w, h), 'utf8');
    execFileSync(chrome, [
      '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
      '--force-device-scale-factor=1', `--window-size=${w},${h}`, '--default-background-color=00000000',
      `--user-data-dir=${join(dir, 'profile')}`, '--virtual-time-budget=3000',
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
