import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (/\.(js|mjs)$/.test(path)) execFileSync(process.execPath, ['--check', path], { stdio: 'inherit' });
  }
}

for (const dir of ['src', 'data', 'scripts', 'learning', 'documents', 'assessment']) walk(join(root, dir));
console.log('JavaScript syntax OK');

const learningRoot = join(root, 'learning');
const { PUBLIC_FILES } = await import(pathToFileURL(join(root, 'scripts/public-files.mjs')).href);
const { isVersionedLectureHtml, cacheControlFor, IMMUTABLE_LECTURE_CACHE, LOCAL_DEV_CACHE } = await import(pathToFileURL(join(root, 'scripts/cache-policy.mjs')).href);
const { protocols } = await import(pathToFileURL(join(root, 'src/data/protocol-registry.js')).href);
for (const filename of readdirSync(join(learningRoot, 'protocols')).filter(name => name.endsWith('.json'))) {
  const configPath = `learning/protocols/${filename}`;
  const config = JSON.parse(readFileSync(join(root, configPath), 'utf8'));
  if (!PUBLIC_FILES.has(configPath) || !Array.isArray(config.modules) || !config.modules.length) throw new Error(`Invalid learning config: ${configPath}`);
  const ids = new Set();
  for (const module of config.modules) {
    if (typeof module.id !== 'string' || !module.id || ids.has(module.id) || typeof module.title !== 'string' || !module.title ||
        typeof module.src !== 'string' || !/^modules\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+\.html$/.test(module.src) ||
        !isVersionedLectureHtml(`learning/${module.src}`) ||
        !Number.isFinite(module.durationHint) || module.durationHint <= 0 ||
        !existsSync(join(learningRoot, module.src)) || !PUBLIC_FILES.has(`learning/${module.src}`)) throw new Error(`Invalid module in ${configPath}`);
    ids.add(module.id);
  }
}
for (const protocol of protocols) if (protocol.learning && (!PUBLIC_FILES.has(protocol.learning.config) || !existsSync(join(root, protocol.learning.config)))) throw new Error(`Missing learning config: ${protocol.id}`);
console.log('Learning configurations OK');
const {validateBank}=await import(pathToFileURL(join(root,'assessment/bank.js')).href);
const {calculateResults}=await import(pathToFileURL(join(root,'assessment/results.js')).href);
for(const p of protocols) if(p.assessment){
  if(!PUBLIC_FILES.has(p.assessment.bank)||!PUBLIC_FILES.has(p.assessment.href.split('?')[0])) throw Error('Missing assessment');
  const b=validateBank(JSON.parse(readFileSync(join(root,p.assessment.bank),'utf8')),p.id);
  const threshold=Math.ceil(b.questions.length*b.settings.passingPercent/100);
  const cases=[...new Set([0,Math.max(0,threshold-1),threshold,Math.min(b.questions.length,threshold+1),b.questions.length])];
  for(const n of cases){
    const answers=new Map(b.questions.slice(0,n).map(q=>[q.id,q.correctOptionId]));
    const r=calculateResults(b,answers);
    if(r.correct!==n || r.percent!==100*n/b.questions.length || r.passed!==(100*n>=b.settings.passingPercent*b.questions.length)) throw Error('Invalid assessment result');
  }
}
console.log('Assessment banks and scoring OK');
for (const name of PUBLIC_FILES) if (!existsSync(join(root, name))) throw new Error('Missing public asset: '+name);
for (const license of ['assets/fonts/OFL-Inmost.txt', 'assets/fonts/OFL-Cormorant.txt']) {
  if (!PUBLIC_FILES.has(license) || !existsSync(join(root, license))) throw new Error('Missing public font license: ' + license);
}
for (const name of PUBLIC_FILES) {
  if (name.startsWith('learning/modules/') && name.endsWith('.html') && !isVersionedLectureHtml(name)) throw new Error('Unversioned lecture HTML: ' + name);
  if (isVersionedLectureHtml(name) && cacheControlFor(name) !== IMMUTABLE_LECTURE_CACHE) throw new Error('Lecture cache policy mismatch: ' + name);
}
if (cacheControlFor('learning/index.html', { local: true }) !== LOCAL_DEV_CACHE) throw new Error('Local shell cache must stay no-store');
if (cacheControlFor('learning/protocols/protocol-01.json') === IMMUTABLE_LECTURE_CACHE) throw new Error('JSON configs must not use immutable lecture cache');
const lobbyCss = readFileSync(join(root, 'src/styles/lobby.css'), 'utf8');
if (/\.searchbox input\{[^}]*outline:\s*none/.test(lobbyCss)) throw new Error('Search input still hides focus outline');
for (const p of protocols) if (p.document) {
  const d=p.document;
  if (!PUBLIC_FILES.has(d.href.split('?')[0]) || !PUBLIC_FILES.has(d.src) || !readFileSync(join(root,d.src)).subarray(0,5).equals(Buffer.from('%PDF-')) || !d.previews?.length || d.previews.some(name=>!PUBLIC_FILES.has(name))) throw new Error('Invalid document: '+p.id);
}
console.log('Public assets and protocol documents OK');

const uk = (await import(pathToFileURL(join(root, 'src/i18n/locales/uk.js')).href)).default;
const en = (await import(pathToFileURL(join(root, 'src/i18n/locales/en.js')).href)).default;
const ukKeys = Object.keys(uk);
const enKeys = Object.keys(en);
const onlyUk = ukKeys.filter(key => !(key in en));
const onlyEn = enKeys.filter(key => !(key in uk));
if (onlyUk.length || onlyEn.length) {
  console.error('i18n key mismatch');
  if (onlyUk.length) console.error('only uk:', onlyUk);
  if (onlyEn.length) console.error('only en:', onlyEn);
  process.exit(1);
}
console.log(`i18n dictionaries OK (${ukKeys.length} keys each)`);

const required = [
  'cookies.title', 'cookies.welcomeTitle', 'cookies.saved',
  'lobby.info.title', 'lobby.library.empty', 'lobby.modal.close',
  'site.languageLabel', 'Матеріал готується',
  'player.errorUnavailable', 'player.errorHttp', 'player.errorNetwork',
  'player.errorTimeout', 'player.errorStructure', 'player.retry'
];
const missing = required.filter(key => !(key in uk) || !(key in en));
if (missing.length) {
  console.error('Missing required i18n keys:', missing);
  process.exit(1);
}
console.log('Required localization keys present');

await import('./check-cache.mjs');
