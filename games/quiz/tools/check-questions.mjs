#!/usr/bin/env node
// فحص بنك الأسئلة: تكرار نصي (بتطبيع قوي)، أسئلة ناقصة، وتوزيع مستويات الصعوبة.
// التشغيل: node games/quiz/tools/check-questions.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'js');
const cats = ['football', 'art', 'history', 'geo', 'general', 'deen'];
const arDigits = '٠١٢٣٤٥٦٧٨٩';
const QUESTION_WORDS = ['مين', 'ايه', 'إيه', 'كام', 'عدد', 'ما', 'من', 'أنهي', 'انهي', 'أي', 'اي', 'اذكر', 'إذكر'];

// تطبيع: شيل التشكيل والتطويل، وحّد الهمزات والياء والتاء المربوطة، وحّد الأرقام،
// شيل علامات الترقيم والمسافات، وشيل أدوات الاستفهام من أول السؤال.
export function normalizeQuestion(text) {
  let t = text
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, (d) => String(arDigits.indexOf(d)))
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ');
  const words = t.trim().split(/\s+/).filter(Boolean);
  while (words.length && (QUESTION_WORDS.includes(words[0]) || ['فى', 'في', 'عن', 'هو'].includes(words[0]))) words.shift();
  return words.join('');
}

export function parseQuestions(source) {
  const re = /\{\s*q:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*,\s*c:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*,\s*w:\s*\[([^\]]*)\](?:\s*,\s*(?:lv|d):\s*(\d))?/g;
  const out = [];
  let m;
  while ((m = re.exec(source))) {
    out.push({
      q: m[1] !== undefined ? m[1] : m[2],
      c: m[3] !== undefined ? m[3] : m[4],
      w: (m[5].match(/'[^']*'|"[^"]*"/g) || []).map((x) => x.slice(1, -1)),
      lv: m[6] ? Math.max(1, Number(m[6])) : 1,
    });
  }
  return out;
}

function main() {
  let total = 0;
  let problems = 0;
  for (const cat of cats) {
    const qs = parseQuestions(readFileSync(join(dir, `data-${cat}.js`), 'utf8'));
    total += qs.length;
    const seen = new Map();
    const dups = [];
    const bad = [];
    const bands = { 1: 0, 2: 0, 3: 0, 4: 0 };
    for (const item of qs) {
      if (!item.q || !item.c || item.w.length !== 3) bad.push(item.q || '(بدون نص)');
      if (item.w.includes(item.c)) bad.push(`${item.q} (الإجابة موجودة في الاختيارات)`);
      bands[item.lv] = (bands[item.lv] || 0) + 1;
      const key = normalizeQuestion(item.q);
      if (seen.has(key)) dups.push([seen.get(key), item.q]);
      else seen.set(key, item.q);
    }
    problems += dups.length + bad.length;
    console.log(`${cat}: ${qs.length} سؤال · تكرار ${dups.length} · مشاكل ${bad.length} · نطاقات ${JSON.stringify(bands)}`);
    dups.forEach(([a, b]) => console.log(`   تكرار: "${a}" || "${b}"`));
    bad.forEach((q) => console.log(`   مشكلة: ${q}`));
  }
  console.log(`الإجمالي: ${total} سؤال · مشاكل: ${problems}`);
  if (problems) process.exitCode = 1;
}

if (process.argv[1] && process.argv[1].endsWith('check-questions.mjs')) main();
