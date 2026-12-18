// Ambil lowongan remote dari beberapa sumber, saring yang bisa dilamar dari Indonesia,
// lalu simpan ke data/jobs.json. Dijalankan GitHub Actions tiap minggu. Node 20+, tanpa paket tambahan.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pemula } from './pemula.mjs';

const UA = 'loker-remote-aman (+https://github.com/garanyatiga/loker)';
const MAX_AGE_DAYS = 60;
const DEBUG = {};
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- aturan penyaringan ----------
const RE_ID = /\b(indonesia|indonesian|jakarta|bali|bandung|surabaya|yogyakarta|medan)\b/i;
const RE_APAC = /\b(apac|apj|asia[\s-]*pacific|asia pasifik|south[\s-]*east asia|southeast asia|asean|sea region)\b/i;
const RE_ASIA = /\basia\b/i;
const RE_WORLD = /\b(anywhere|worldwide|world-wide|global|globally|any location|all countries|international)\b/i;
const RE_ONLY_ELSEWHERE = /\b(us|usa|u\.s\.|united states|uk|canada|europe|eu|emea|latam|india|philippines)[\s-]*only\b|must (be|reside|live)[^.]{0,30}\b(us|usa|united states|uk|canada|europe|india|philippines)\b/i;

const RE_IT = /engineer|developer|devops|software|architect|data scien|machine learning|\bml\b|infrastructure|back[\s-]?end|front[\s-]?end|full[\s-]?stack|\bqa\b|\bsre\b|kubernetes|programmer|\bios\b|android|blockchain dev|smart contract|security analyst|penetration|cyber|service desk|help ?desk analyst|vdi|netsuite|systems manager|\bsox\b|\biam\b|scientist|data center|it support|it associate|it specialist|technical account manager/i;
const RE_RISKY = /\b(trader|trading|forex|funded account|firm capital|commission[\s-]only|mlm|crypto signals)\b/i;
const RE_EXEC = /\b(region head|regional head|vice president|vp|svp|evp|chief|head of|director|general manager|country manager|principal)\b/i;
const RE_FOREIGN_LANG = /\b(japanese|korean|mandarin|chinese|cantonese|german|french|spanish|portuguese|italian|dutch|arabic|persian|farsi|kurdish|georgian|burmese|karen|telugu|hindi|tamil|vietnamese|thai|turkish|russian|polish|ukrainian|hebrew|greek|swedish|norwegian|danish|finnish|czech|romanian|hungarian|bengali|urdu|malay|tagalog|filipino|kyrgyz|kazakh|uzbek|swahili|amharic|hausa|yoruba|zulu|afrikaans|estonian|latvian|lithuanian|slovak|slovenian|croatian|serbian|bulgarian|albanian|armenian|azerbaijani|mongolian|nepali|sinhala|khmer|lao|punjabi|gujarati|marathi|kannada|malayalam)\b/i;
const RE_CJK = /[぀-ヿ㐀-鿿가-힯]/;
// Judul yang menyebut negara/wilayah lain biasanya hanya untuk orang di sana.
const RE_OTHER_PLACE = /\b(northeast asia|north asia|east asia|emea|latam|north america|na|americas|europe|european|uk|uki|us|usa|u\.s\.|canada|australia|anz|new zealand|nz|japan|korea|china|greater china|hong kong|taiwan|singapore|malaysia|philippines|thailand|vietnam|india|pakistan|bangladesh|brazil|mexico|germany|france|dach|nordics?|benelux|middle east|mena|africa|turkey|uae|dubai|saudi|israel|spain|italy|poland|netherlands|united states|united kingdom|switzerland|austria|belgium|ireland|portugal|sweden|denmark|norway|finland|czech|romania|bulgaria|greece|argentina|chile|colombia|peru|el salvador|costa rica|south africa|nigeria|kenya|egypt|morocco|amer|san francisco|los angeles|new york|seattle|austin|chicago|boston|denver|atlanta|miami|dallas|houston|toronto|vancouver|london|berlin|paris|amsterdam|dublin|tallahassee|tennessee|maryland|arizona|az|nm|sled|pubsec|federal)\b/i;
const RE_LOCAL_LICENSE = /\b(license|licensed|registered nurse|nurse|therapist|physician|lpc|lcsw|lcdc|lmft|rn|lpn|cpa|nmls|pennsylvania|california|texas|florida|new york|ohio|illinois|arizona|colorado|virginia|carolina|michigan|new jersey|massachusetts)\b/i;

const RE_BEG_YES = /\b(junior|jr\.?|entry|graduate|grad|intern|internship|magang|trainee|apprentice|associate|assistant|representative|coordinator|specialist|agent|moderator|tutor|teacher|transcri\w*|annotat\w*|rater|evaluator|admin\w*|support|onboarding|ambassador|contributor|freelance|writer|copywriter|reviewer|translator|transcriber|designer)\b/i;
const RE_BEG_NO = /\b(senior|sr\.?|lead|manager|head|director|principal|staff|expert|strategist|architect|consultant|counsel|attorney|lawyer|phd|physicist|chemist|expert|specialist ii|executive(?! assistant)|ii|iii|iv)\b/i;

const CATS = [
  ['Proyek AI (freelance)', /ai trainer|ai training|data contributor|evaluator|annotat|\brater\b|task creator|problem writer|ai data/i],
  ['Penerjemah', /language specialist|bahasa|translat|interpret|locali[sz]|linguist|transcri|subtitl/i],
  ['Mengajar', /teach|tutor|instructor|educator|curriculum|lecturer/i],
  ['Desain', /design|graphic|video|creative|illustrat|motion|animator|\bux\b|\bui\b|photo/i],
  ['Customer service', /support|customer|client experience|client success|success|help ?desk|service|community moderator|moderator|onboarding expert/i],
  ['Admin & VA', /assistant|\badmin\b|administrator|administrative|onboarding|document|data entry|clerk|receptionist|virtual/i],
  ['Marketing & konten', /marketing|content|social|seo|copy|writer|editor|community|brand|communications|media|growth|\bpr\b|influencer|ads|campaign|demand gen/i],
  ['Sales & bisnis', /sales|account executive|business development|\bbdr\b|\bsdr\b|partnership|account manag|revenue|affiliate|relationship|channel|alliance/i],
  ['Operasional', /operation|\bops\b|coordinator|project|program|analyst|\bhr\b|recruit|talent|people|payroll|legal|compliance|finance|accounting|bookkeep|kyc|procurement|planner|research/i],
];

export function geoLabel(text) {
  const t = String(text || '');
  if (RE_ONLY_ELSEWHERE.test(t) && !RE_ID.test(t)) return null;
  if (RE_ID.test(t)) return 'Indonesia (remote)';
  if (RE_APAC.test(t)) return 'Asia Pasifik (APAC)';
  if (RE_ASIA.test(t)) return 'Asia';
  if (RE_WORLD.test(t)) return 'Seluruh dunia';
  return null;
}

export function category(title) {
  for (const [name, re] of CATS) if (re.test(title)) return name;
  return 'Lainnya';
}

// Aturan lama (hanya dari judul). Dipakai sebagai pembanding di data/review.json saat SUMBER_DEBUG; aturan yang dipakai ada di pemula.mjs.
export function isBeginnerLama(title, level = '') {
  if (/entry|junior|intern/i.test(level)) return true;
  // Pengumpulan data AI (rekam video, foto, dsb.) tidak butuh pengalaman, walau judulnya memakai kata "Expert".
  if (/data contributor|video data|face motion|voice data|photo data/i.test(title) && !/phd|doctor|clinical|lawyer/i.test(title)) return true;
  return RE_BEG_YES.test(title) && !RE_BEG_NO.test(title);
}

export function titleOk(title) {
  const t = String(title || '');
  if (!t || RE_CJK.test(t) || RE_IT.test(t) || /\bIT\b/.test(t) || RE_EXEC.test(t) || RE_RISKY.test(t)) return false;
  const indo = /indonesia|bahasa|\bsea\b|southeast asia|asean|apac|apj|asia[ -]?pacific|global|worldwide/i.test(t);
  if (RE_FOREIGN_LANG.test(t) && !/indonesian|bahasa/i.test(t)) return false;
  if (/english to (?!indonesian|bahasa)/i.test(t)) return false;
  const hoursOnly = /\b(hours|time ?zone|shift|pst|est|cst)\b/i.test(t);
  if (RE_OTHER_PLACE.test(t) && !indo && !hoursOnly) return false;
  if (RE_LOCAL_LICENSE.test(t)) return false;
  return true;
}

export function jobType(s) {
  const t = String(s || '').toLowerCase();
  if (/intern/.test(t)) return 'Magang';
  if (/part/.test(t)) return 'Part time';
  if (/contract|freelance|temporary|contractor/.test(t)) return 'Kontrak/Freelance';
  if (/full/.test(t)) return 'Full time';
  return '';
}

function money(min, max, cur = 'USD', per = 'tahun') {
  if (!min && !max) return '';
  cur = cur || 'USD';
  // Rupiah ditulis dalam juta: "Rp315–342 juta/tahun", bukan "IDR 315000rb".
  if (cur === 'IDR') {
    const big = Math.max(min || 0, max || 0) >= 1e6;
    const u = big ? 1e6 : 1e3, w = big ? ' juta' : ' rb';
    const n = v => (v / u).toLocaleString('id-ID', { maximumFractionDigits: 1 });
    const range = min && max && min !== max ? `${n(min)}–${n(max)}` : n(min || max);
    return `Rp${range}${w}/${per}`;
  }
  const k = n => (n >= 1e6 ? +(n / 1e6).toFixed(1) + 'jt' : n >= 1000 ? Math.round(n / 1000) + 'rb' : String(n));
  const range = min && max && min !== max ? `${k(min)}–${k(max)}` : k(min || max);
  return `${cur} ${range}/${per}`;
}

const isoDate = v => {
  const d = typeof v === 'number' ? new Date(v < 1e12 ? v * 1000 : v) : new Date(v);
  return isNaN(d) ? '' : d.toISOString().slice(0, 10);
};

// Satu pintu masuk: semua sumber lewat sini supaya aturannya sama.
export function make({ title, company, geoText, type, level, date, salary, url, src, worldOk = false, desc = '' }) {
  const t = String(title || '').replace(/\s+/g, ' ').trim();
  if (!titleOk(t) || !url) return null;
  const geo = geoLabel(geoText);
  if (!geo) return null;
  // "Seluruh dunia" dari situs pengumpul sering ternyata khusus AS/Eropa. Hanya dipercaya kalau ditulis perusahaannya sendiri.
  if (geo === 'Seluruh dunia' && !worldOk) return null;
  const d = isoDate(date);
  if (!d) return null;
  if ((Date.now() - new Date(d)) / 864e5 > MAX_AGE_DAYS) return null;
  const p = pemula({ title: t, level, type, desc });
  const job = { t, c: String(company || '').trim(), geo, cat: category(t), type: jobType(type), beg: p.beg, ...(p.why ? { why: p.why } : {}), d, sal: salary || '', u: url, src };
  if (process.env.SUMBER_DEBUG) Object.defineProperty(job, '_r', { value: { lama: isBeginnerLama(t, level), level: level || '', dl: String(desc || '').length, no: p.no, sig: p.sig } });
  return job;
}

// ---------- pengambil data ----------
async function getJSON(url, tries = 2) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
      if (r.status === 404) return null;
      if (r.status === 429) { await sleep(((+r.headers.get('retry-after')) || 20) * 1000); continue; }
      if (!r.ok) throw new Error(r.status);
      return await r.json();
    } catch (e) {
      if (i === tries - 1) { console.warn('  gagal', url, e.message); return null; }
      await sleep(3000);
    }
  }
  return null;
}

async function jobicy() {
  const out = [], seen = new Set();
  const inds = ['', 'supporting', 'marketing', 'copywriting', 'design-multimedia', 'admin', 'accounting-finance', 'hr', 'sales', 'education', 'seo', 'smm', 'business', 'management'];
  for (const geo of ['apac', 'asia', 'anywhere', 'indonesia']) for (const ind of inds) {
    const j = await getJSON(`https://jobicy.com/api/v2/remote-jobs?count=100&geo=${geo}${ind ? '&industry=' + ind : ''}`);
    for (const x of j?.jobs || []) {
      if (seen.has(x.id)) continue; seen.add(x.id);
      out.push(make({
        title: x.jobTitle, company: x.companyName, geoText: x.jobGeo, type: (x.jobType || []).join(' '), level: x.jobLevel,
        date: x.pubDate, salary: money(x.annualSalaryMin, x.annualSalaryMax, x.salaryCurrency), url: x.url, src: 'Jobicy', desc: x.jobDescription || x.jobExcerpt,
      }));
    }
    await sleep(700);
  }
  return out;
}

async function remoteok() {
  const out = [], seen = new Set();
  const tags = ['', 'customer-support', 'support', 'marketing', 'writing', 'copywriting', 'design', 'sales', 'virtual-assistant', 'non-tech', 'content', 'social-media', 'admin', 'operations', 'teaching', 'translation', 'seo', 'video', 'customer-success', 'recruiter', 'hr', 'accounting'];
  for (const tag of tags) {
    const j = await getJSON('https://remoteok.com/api' + (tag ? '?tags=' + tag : ''));
    for (const x of (j || []).slice(1)) {
      if (!x?.id || seen.has(x.id)) continue; seen.add(x.id);
      out.push(make({
        title: x.position, company: x.company, geoText: x.location, type: '', date: x.date,
        salary: money(x.salary_min, x.salary_max), url: x.url, src: 'Remote OK', desc: x.description,
      }));
    }
    await sleep(1500);
  }
  return out;
}

function rjGeo(x) {
  // RemoteJobs.org: hanya yang daftar negaranya jelas memuat Indonesia.
  const allowed = (x.location_normalization?.allowed_countries || []).map(c => String(c).toUpperCase());
  return allowed.includes('ID') || allowed.includes('IDN') ? 'Indonesia' : '';
}

async function remotejobsorg() {
  // Per kategori lalu seluruh katalog, supaya tidak ada yang terlewat. Saring yang daftar negaranya memuat Indonesia.
  const out = [], seen = new Set();
  const take = j => { for (const x of j?.data || []) {
    if (seen.has(x.id)) continue; seen.add(x.id);
    out.push(make({
      title: x.title, company: x.company?.name, geoText: rjGeo(x), type: x.type || (x.employment_types || []).join(' '),
      date: x.posted_at, salary: x.salary_text || '', url: x.apply_url || x.url, src: 'RemoteJobs.org', desc: x.description || x.description_html || x.description_text || x.summary,
    }));
  } };
  const cats = ['ai-training', 'customer-support', 'customer-service', 'marketing', 'sales', 'writing', 'design', 'graphic-design', 'human-resources', 'finance', 'accounting', 'education', 'teaching', 'translation', 'data-entry', 'virtual-assistant', 'general', 'legal', 'compliance', 'operations', 'project-management', 'product', 'healthcare', 'curriculum-development', ''];
  for (const cat of cats) {
    for (let off = 0; off < 1000; off += 50) {
      const j = await getJSON(`https://remotejobs.org/api/v1/jobs?limit=50&offset=${off}${cat ? '&category=' + cat : ''}`, 3);
      take(j);
      await sleep(1500);
      if (!j || !j.pagination?.has_more) break;
    }
  }
  return out;
}

// Himalayas: cari per negara (Indonesia), tanpa lowongan "seluruh dunia". Wajib kredit ke Himalayas (tampil "via Himalayas").
async function himalayas() {
  const out = [], seen = new Set();
  const per = { annual: 'tahun', yearly: 'tahun', monthly: 'bulan', weekly: 'minggu', hourly: 'jam' };
  for (let page = 1; page <= 40; page++) {
    const j = await getJSON(`https://himalayas.app/jobs/api/search?country=Indonesia&exclude_worldwide=true&sort=recent&page=${page}`, 3);
    const jobs = j?.jobs || [];
    if (!jobs.length) break;
    let old = 0;
    for (const x of jobs) {
      if (seen.has(x.guid)) continue; seen.add(x.guid);
      const geo = (x.locationRestrictions || []).join(' | ');
      const o = make({
        title: x.title, company: x.companyName, geoText: geo, type: x.employmentType, level: (x.seniority || []).join(' '),
        date: x.pubDate, salary: money(x.minSalary, x.maxSalary, x.currency, per[x.salaryPeriod] || 'tahun'), url: x.applicationLink || x.guid, src: 'Himalayas', desc: x.description || x.excerpt,
      });
      if (isoDate(x.pubDate) && (Date.now() - new Date(isoDate(x.pubDate))) / 864e5 > MAX_AGE_DAYS) old++;
      out.push(o);
    }
    if (old === jobs.length) break; // sudah lewat 60 hari
    await sleep(1500);
  }
  return out;
}

// Working Nomads: daftar lowongan terbaru dalam satu JSON.
async function workingnomads() {
  const j = await getJSON('https://www.workingnomads.com/api/exposed_jobs/');
  return (Array.isArray(j) ? j : []).map(x => make({
    title: x.title, company: x.company_name, geoText: x.location, type: x.tags,
    date: x.pub_date, url: x.url, src: 'Working Nomads', desc: x.description,
  }));
}

// We Work Remotely: RSS per kategori. Kolom <region> berisi "Asia Only", "Anywhere in the World", dst.
async function getText(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
    return r.ok ? await r.text() : '';
  } catch (e) { console.warn('  gagal', url, e.message); return ''; }
}
const xmlTag = (s, tag) => {
  const m = s.match(new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
  return m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').trim() : '';
};
async function wwr() {
  const out = [], seen = new Set();
  const cats = ['remote-customer-support-jobs', 'remote-sales-and-marketing-jobs', 'remote-design-jobs', 'remote-copywriting-jobs', 'remote-management-and-finance-jobs', 'all-other-remote-jobs'];
  for (const c of cats) {
    const xml = await getText(`https://weworkremotely.com/categories/${c}.rss`);
    for (const it of xml.split('<item>').slice(1)) {
      const link = xmlTag(it, 'link'); if (!link || seen.has(link)) continue; seen.add(link);
      const full = xmlTag(it, 'title'); const i = full.indexOf(':');
      out.push(make({
        title: i > 0 ? full.slice(i + 1) : full, company: i > 0 ? full.slice(0, i) : '', geoText: xmlTag(it, 'region'),
        type: xmlTag(it, 'type'), date: xmlTag(it, 'pubDate'), url: link, src: 'We Work Remotely', desc: xmlTag(it, 'description'),
      }));
    }
    await sleep(1000);
  }
  return out;
}

// Sistem rekrutmen lain yang dipakai banyak perusahaan remote: Workable, SmartRecruiters, Recruitee.
// Workable: coba endpoint widget dulu, lalu endpoint publik yang tertulis di help.workable.com.
async function getJSONStatus(url) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
    return { status: r.status, j: r.ok ? await r.json().catch(() => null) : null };
  } catch (e) { return { status: 'err ' + e.message, j: null }; }
}
async function workable(slug, name) {
  let res = await getJSONStatus(`https://apply.workable.com/api/v1/widget/accounts/${slug}?details=true`);
  const tried = [res.status];
  if (!res.j?.jobs) { await sleep(500); res = await getJSONStatus(`https://www.workable.com/api/accounts/${slug}`); tried.push(res.status); }
  if (process.env.SUMBER_DEBUG) DEBUG['status:workable:' + slug] = tried;
  const j = res.j;
  return (j?.jobs || []).map(x => {
    const locs = (x.locations || []).map(l => [l.city, l.region, l.country].filter(Boolean).join(', '));
    const loc = [x.country, ...locs].filter(Boolean).join(' | ');
    if (!x.telecommuting && !/remote|anywhere|worldwide/i.test(loc + ' ' + x.title)) return null;
    // Judul seperti "(global, remote)" atau "remote from anywhere" ikut dibaca sebagai lokasi, karena ditulis perusahaannya sendiri.
    const titleGeo = /\b(global|globally|anywhere|worldwide|apac|asia|indonesia)\b/i.test(x.title) ? x.title : '';
    return make({ title: x.title, company: name || j.name, geoText: [loc, titleGeo].filter(Boolean).join(' | '), type: x.employment_type, date: x.published_on || x.created_at, url: x.url || x.shortlink, src: 'Karier resmi ' + (name || j.name), worldOk: true, desc: [x.description, x.requirements].filter(Boolean).join(' ') });
  });
}

async function smartrecruiters(id, name) {
  const j = await getJSON(`https://api.smartrecruiters.com/v1/companies/${id}/postings?limit=100`);
  return (j?.content || []).map(x => {
    const l = x.location || {};
    if (!(l.remote || l.fullyRemote || /remote/i.test(x.name))) return null;
    const loc = [l.city, l.region, l.country === 'id' ? 'Indonesia' : l.country, l.fullLocation].filter(Boolean).join(' | ');
    return make({ title: x.name, company: name, geoText: loc, type: x.typeOfEmployment?.label, level: x.experienceLevel?.label, date: x.releasedDate, url: `https://jobs.smartrecruiters.com/${id}/${x.id}`, src: 'Karier resmi ' + name, worldOk: true });
  });
}

async function recruitee(slug, name) {
  const j = await getJSON(`https://${slug}.recruitee.com/api/offers/`);
  return (j?.offers || []).map(x => {
    if (!(x.remote || /remote/i.test(x.location + ' ' + x.title))) return null;
    const loc = [x.location, x.country, x.country_code === 'ID' ? 'Indonesia' : ''].filter(Boolean).join(' | ');
    return make({ title: x.title, company: name, geoText: loc, type: x.employment_type_code, level: x.experience_code, date: x.published_at || x.created_at, url: x.careers_url, src: 'Karier resmi ' + name, worldOk: true, desc: [x.description, x.requirements].filter(Boolean).join(' ') });
  });
}

async function greenhouse(slug, name) {
  const j = await getJSON(`https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
  return (j?.jobs || []).map(x => {
    const loc = x.location?.name || '';
    if (!/remote|home[\s-]?based|work from home|anywhere|worldwide/i.test(loc + ' ' + x.title)) return null;
    return make({ title: x.title, company: name, geoText: loc, date: x.first_published || x.updated_at, url: x.absolute_url, src: 'Karier resmi ' + name, worldOk: true, desc: x.content });
  });
}

async function lever(slug, name) {
  const j = await getJSON(`https://api.lever.co/v0/postings/${slug}?mode=json`);
  return (Array.isArray(j) ? j : []).map(x => {
    const c = x.categories || {};
    const loc = [c.location, ...(c.allLocations || [])].filter(Boolean).join(' | ');
    if (x.workplaceType !== 'remote' && !/remote/i.test(loc + ' ' + (c.commitment || ''))) return null;
    const geo = x.country === 'ID' ? 'Indonesia ' + loc : loc;
    return make({ title: x.text, company: name, geoText: geo, type: c.commitment, date: x.createdAt, url: x.hostedUrl, src: 'Karier resmi ' + name, worldOk: true, desc: [x.descriptionPlain, ...(x.lists || []).map(l => (l.text || '') + '. ' + (l.content || '')), x.additionalPlain].filter(Boolean).join(' ') });
  });
}

async function ashby(slug, name) {
  const j = await getJSON(`https://api.ashbyhq.com/posting-api/job-board/${slug}`);
  return (j?.jobs || []).map(x => {
    if (!(x.isRemote || x.workplaceType === 'Remote')) return null;
    const loc = [x.location, ...(x.secondaryLocations || []).map(l => l.location), x.address?.postalAddress?.addressCountry].filter(Boolean).join(' | ');
    return make({ title: x.title, company: name, geoText: loc, type: x.employmentType, date: x.publishedAt, url: x.jobUrl, src: 'Karier resmi ' + name, worldOk: true, desc: x.descriptionPlain || x.descriptionHtml });
  });
}

async function companies() {
  const cfg = JSON.parse(await readFile(new URL('./companies.json', import.meta.url), 'utf8'));
  const out = [];
  for (const [ats, fn] of [['greenhouse', greenhouse], ['lever', lever], ['ashby', ashby], ['workable', workable], ['smartrecruiters', smartrecruiters], ['recruitee', recruitee]]) {
    for (const [slug, name] of cfg[ats] || []) {
      const r = await fn(slug, name);
      if (process.env.SUMBER_DEBUG) DEBUG[ats + ':' + slug] = [r.length, r.filter(Boolean).length];
      out.push(...r); await sleep(300);
    }
  }
  return out;
}

// ---------- gabung & simpan ----------
export function finalize(all) {
  const key = j => (j.t + '|' + j.c).toLowerCase().replace(/[^a-z0-9|]+/g, '');
  const pick = new Map();
  for (const j of all.filter(Boolean)) {
    const k = key(j), old = pick.get(k);
    // Kalau dobel, utamakan link langsung dari perusahaan.
    if (!old || (j.src.startsWith('Karier') && !old.src.startsWith('Karier'))) pick.set(k, j);
  }
  return [...pick.values()].sort((a, b) => b.d.localeCompare(a.d) || a.t.localeCompare(b.t));
}

async function main() {
  const file = new URL('../data/jobs.json', import.meta.url);
  const sources = { Jobicy: jobicy, 'Remote OK': remoteok, 'RemoteJobs.org': remotejobsorg, Himalayas: himalayas, 'Working Nomads': workingnomads, 'We Work Remotely': wwr, 'Karier resmi perusahaan': companies };
  const all = [], counts = {};
  for (const [name, fn] of Object.entries(sources)) {
    console.log('Mengambil', name);
    try { const r = (await fn()).filter(Boolean); counts[name] = r.length; all.push(...r); }
    catch (e) { console.warn('Sumber gagal:', name, e.message); counts[name] = 0; }
    console.log('  ', counts[name], 'lowongan lolos saringan');
  }
  const jobs = finalize(all);
  // Catat kapan lowongan pertama kali muncul di situs (f), untuk label "Baru minggu ini".
  // Lowongan lama yang belum punya catatan memakai tanggal posting-nya.
  const today = new Date().toISOString().slice(0, 10);
  let prev = {};
  try { prev = Object.fromEntries((JSON.parse(await readFile(file, 'utf8')).jobs || []).map(j => [j.u, j.f || j.d])); } catch {}
  const hadPrev = Object.keys(prev).length > 0;
  for (const j of jobs) j.f = prev[j.u] || (hadPrev ? today : j.d);
  console.log('Total setelah buang duplikat:', jobs.length, '| ramah pemula:', jobs.filter(j => j.beg).length);
  if (jobs.length < 15) { console.error('Hasil terlalu sedikit, data lama tidak ditimpa.'); process.exit(1); }
  await writeFile(file, JSON.stringify({ updated: new Date().toISOString(), counts, jobs }, null, 1) + '\n');
  if (process.env.SUMBER_DEBUG) await writeFile(new URL('../data/review.json', import.meta.url), JSON.stringify(jobs.map(j => ({ t: j.t, c: j.c, src: j.src, u: j.u, beg: j.beg, why: j.why || '', ...(j._r || {}) })), null, 1));
  if (process.env.SUMBER_DEBUG) await writeFile(new URL('../data/debug.json', import.meta.url), JSON.stringify({ counts, companies: DEBUG, perSrc: jobs.reduce((m, j) => (m[j.src] = (m[j.src] || 0) + 1, m), {}), beg: jobs.filter(j => j.beg).length }, null, 1));
  await render();
}

// Tulis daftar lowongan langsung ke HTML dan sitemap, supaya Google bisa membaca isinya tanpa menjalankan JavaScript.
const SITE = 'https://garanyatiga.github.io/loker/';
// Halaman lain yang masuk sitemap: tiap folder yang punya index.html dan tidak memakai noindex.
// Jadi saat sebuah halaman dirilis (noindex dihapus), halaman itu otomatis ikut masuk sitemap.
async function publicPages() {
  const root = new URL('../', import.meta.url);
  const dirs = (await readdir(root, { withFileTypes: true })).filter(e => e.isDirectory() && !e.name.startsWith('.') && !['data', 'scripts', 'server', 'node_modules'].includes(e.name)).map(e => e.name).sort();
  const out = [];
  for (const dir of dirs) {
    const html = await readFile(new URL(`${dir}/index.html`, root), 'utf8').catch(() => null);
    if (html && !/<meta[^>]+name=["']robots["'][^>]*noindex/i.test(html)) out.push(`${dir}/`);
  }
  return out;
}
const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function render() {
  const d = JSON.parse(await readFile(new URL('../data/jobs.json', import.meta.url), 'utf8'));
  const beg = [...d.jobs].sort((a, b) => (b.beg - a.beg) || b.d.localeCompare(a.d));
  const list = beg.map(j => `<a class="job" href="${escH(j.u)}" target="_blank" rel="noopener"><span></span><div><h3>${escH(j.t)}</h3><div class="meta"><span class="co">${escH(j.c)}</span><span>${escH(j.geo)}</span>${j.type ? `<span>${escH(j.type)}</span>` : ''}</div>${j.why ? `<p class="why">${escH(j.why)}</p>` : ''}<div class="tags"><span class="tag">${escH(j.cat)}</span><span class="d">${escH(j.d)}</span></div></div><div class="act"><span class="go">Lamar di situs asli</span><span class="src">via ${escH(j.src)}</span></div></a>`).join('\n');
  const idx = new URL('../index.html', import.meta.url);
  const html = await readFile(idx, 'utf8');
  const out = html.replace(/<!--LIST-->[\s\S]*?<!--\/LIST-->/, () => `<!--LIST-->\n${list}\n<!--/LIST-->`);
  await writeFile(idx, out);
  const day = d.updated.slice(0, 10);
  await writeFile(new URL('../sitemap.xml', import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n <url><loc>${SITE}</loc><lastmod>${day}</lastmod><changefreq>weekly</changefreq></url>\n${(await publicPages()).map(p => ` <url><loc>${SITE}${p}</loc><changefreq>monthly</changefreq></url>\n`).join('')}</urlset>\n`);
  console.log('HTML & sitemap diperbarui:', beg.length, 'lowongan');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) (process.argv.includes('--render-only') ? render() : main());
