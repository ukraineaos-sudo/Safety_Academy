import { readFileSync } from 'node:fs';
import { PUBLIC_FILES } from './public-files.mjs';
import { isVersionedLectureHtml, IMMUTABLE_LECTURE_CACHE } from './cache-policy.mjs';

// RU: Проверяет точные правила кэша опубликованных лекций.
// EN: Checks exact cache rules for published lectures.
const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const expected = [...PUBLIC_FILES].filter(isVersionedLectureHtml).sort();
const rules = config.headers.filter(rule => rule.headers.some(header => header.key.toLowerCase() === 'cache-control' && /immutable/i.test(header.value)));
const actual = rules.map(rule => rule.source.slice(1)).sort();
if (JSON.stringify(expected) !== JSON.stringify(actual) || rules.some(rule =>
  !rule.source.startsWith('/') || rule.headers.some(header => header.key.toLowerCase() === 'cache-control' && header.value !== IMMUTABLE_LECTURE_CACHE)
)) throw new Error('Vercel immutable cache rules differ from versioned public lectures');
console.log('Vercel lecture cache rules OK');
