// Aturan label "Ramah pemula" dan alasan singkatnya.
// Semua alasan diambil dari isi lowongan itu sendiri (judul, level dari sumber, dan deskripsi), tidak ada yang dikarang.
// Murah dan otomatis: hanya pencocokan teks, tanpa AI dan tanpa paket tambahan.

// Batas pengalaman yang masih dianggap ramah pemula (tahun). Lowongan yang minta lebih dari ini tidak dapat label.
export const MAX_YRS = 1;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', ndash: '-', mdash: '-', hellip: '...', bull: ' ' };
const decode = s => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);

// HTML (kadang di-escape dua kali, misalnya Greenhouse) jadi teks biasa satu baris.
export function plain(html) {
  let s = String(html || '');
  if (/&lt;\/?[a-z]/i.test(s)) s = decode(s);
  return decode(s.replace(/<(br|\/p|\/li|\/div|\/h\d)[^>]*>/gi, '. ').replace(/<[^>]+>/g, ' '))
    .replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
}

// ---------- sinyal ----------
const RE_TITLE_NO = /\b(senior|sr\.?|lead|manager|head|director|principal|staff|expert|strategist|architect|consultant|counsel|attorney|lawyer|phd|physicist|chemist|executive(?! assistant)|ii|iii|iv)\b/i;
const RE_LEVEL_NO = /senior|manager|director|executive|lead|principal|mid/i;
const RE_LEVEL_YES = /entry|junior|intern|graduate|trainee/i;
const RE_INTERN = /\b(intern|internship|magang|trainee|apprentice(ship)?|graduate program|graduate scheme)\b/i;
const RE_JUNIOR = /\b(junior|jr\.?)\b/i;
const RE_NOEXP = /\b(no (prior |previous |professional |formal |work |relevant )?experience (is )?(required|necessary|needed)|no (prior |previous )?experience\b|without (any )?(prior |previous )?experience|(?:^|[.!?:;]\s*|\b(?:prior|previous|work|professional|formal|relevant|any)\s)experience (is )?not (required|necessary|needed)|tanpa pengalaman|tidak (perlu|wajib|harus) (ber)?pengalaman|belum (punya|memiliki|berpengalaman))/i;
const RE_FRESH = /\b(fresh ?grad(uate)?s?|recent (college |university )?grad(uate)?s?|new grad(uate)?s?|lulusan baru)\b/i;
const RE_ENTRY = /\bentry[- ]level\b/i;
const RE_NOT_ENTRY = /\bnot (an? |for )?entry[- ]level\b/i;
const RE_TRAIN = /\b(paid training|(full|fully|comprehensive|extensive|thorough|initial|complete|structured) training|training (is |will be )?(provided|given|included)|we (will )?(train|teach) you|you will be trained|on[- ]the[- ]job training|(pelatihan|training) (disediakan|diberikan|gratis)|akan dilatih)\b/i;
const RE_PAIDTRAIN = /\bpaid training\b/i;
const RE_ENG_NATIVE = /\b(native(-level)?|mother tongue)[^.]{0,20}\benglish\b|\benglish\b[^.]{0,15}\bnative(-level)?\b/i;
const RE_ENG_BASIC = /\b(basic|conversational)[^.]{0,15}\benglish\b|\benglish\b[^.]{0,20}\b(basic|conversational)\b|bahasa inggris (dasar|pasif)/i;
const RE_ENG_MID = /\b(intermediate|working|b1|b2)[^.]{0,15}\benglish\b|\benglish\b[^.]{0,20}\b(intermediate|b1|b2)\b/i;
const RE_ENG_FLUENT = /\b(fluent|fluency|excellent|strong|proficient|proficiency|advanced|c1|c2)[^.]{0,25}\benglish\b|\benglish\b[^.]{0,25}\b(fluent|fluency|c1|c2)\b/i;
const RE_INDO = /\b(native|fluent|fluency|proficien\w*|speak\w*)[^.]{0,30}\b(indonesian|bahasa)\b|\b(indonesian|bahasa indonesia)\b[^.]{0,20}\b(native|fluent|speaker)/i;
const RE_NODEGREE = /\bno (college |university |bachelor'?s? )?degree (is )?(required|needed|necessary)|degree (is )?not (required|necessary)|tidak wajib (s1|sarjana)/i;
const RE_CREDENTIAL = /\b(ph\.? ?d\.?|doctorate|doctoral|m\.?d\.? degree|medical degree|master'?s degree (is )?required|licensed|license is required|board[- ]certified|cpa required|bar admission)\b/i;

// Syarat tahun pengalaman. Ambil angka minimum dari tiap kalimat yang menyebut pengalaman, lalu pakai yang terbesar (supaya hati-hati).
const RE_YRS = [
  /(\d{1,2})(?:\s*(?:-|to)\s*\d{1,2})?\s*\+?\s*(?:years?|yrs?)'?\s*(?:of\s+)?(?:[\w/&,.+()-]+\s+){0,6}?(?:experience|exp\b)/gi,
  /experience[^.]{0,40}?\b(?:of|minimum|min\.?|at least)?\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/gi,
  /pengalaman[^.]{0,30}?(\d{1,2})\s*\+?\s*tahun/gi,
  /(\d{1,2})\s*\+?\s*tahun\s+pengalaman/gi,
];
const WORDNUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
export function yearsRequired(text) {
  const t = String(text).replace(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d{1,2})\s*\((\d{1,2})\)(?=\s*\+?\s*(?:years?|yrs?))/gi, '$1').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?=\s*\(?\d*\)?\s*\+?\s*(years?|yrs?))/gi, w => WORDNUM[w.toLowerCase()]);
  let max = null, hit = '';
  for (const re of RE_YRS) for (const m of t.matchAll(re)) {
    const n = +m[1];
    if (n < 0 || n > 15) continue;
    if (max === null || n > max) { max = n; hit = m[0]; }
  }
  return { yrs: max, hit };
}

const cut = (text, re) => {
  const m = text.match(re); if (!m) return '';
  const i = m.index;
  return text.slice(Math.max(0, i - 40), Math.min(text.length, i + m[0].length + 40)).trim();
};

// Hasil: { beg: true/false, why: 'alasan singkat' (hanya kalau beg), sig: [...] untuk pengecekan }
export function pemula({ title = '', level = '', type = '', desc = '' }) {
  const t = String(title), lv = String(level || ''), d = plain(desc), all = t + '. ' + d;
  const sig = [];
  const { yrs, hit } = yearsRequired(d);
  if (yrs !== null) sig.push(`tahun:${yrs} "${hit.slice(0, 60)}"`);

  // 1) Yang pasti bukan untuk pemula.
  const no = [];
  if (RE_TITLE_NO.test(t)) no.push('judul senior/manajer/ahli');
  if (yrs !== null && yrs > MAX_YRS) no.push(`minta pengalaman ${yrs} tahun`);
  if (RE_ENG_NATIVE.test(d)) no.push('minta bahasa Inggris setara penutur asli');
  if (RE_CREDENTIAL.test(all)) no.push('minta gelar/lisensi khusus');
  if (RE_NOT_ENTRY.test(d)) no.push('ditulis bukan entry level');

  // 2) Bukti dari lowongan bahwa pemula boleh melamar (minimal satu).
  const noexp = RE_NOEXP.test(d) || yrs === 0, fresh = RE_FRESH.test(all), intern = RE_INTERN.test(t) || /intern/i.test(lv),
    entry = (RE_ENTRY.test(all) && !RE_NOT_ENTRY.test(d)) || /entry/i.test(lv), junior = RE_JUNIOR.test(t) || /junior/i.test(lv),
    train = RE_TRAIN.test(d), oneYr = yrs !== null && yrs >= 1 && yrs <= MAX_YRS;
  const yes = noexp || fresh || intern || entry || junior || train || oneYr;
  // Level dari sumber (misalnya "Mid-level" di Himalayas) hanya menolak kalau isi lowongan tidak menyebut bukti pemula. "Senior" ke atas selalu menolak.
  if (lv && RE_LEVEL_NO.test(lv) && !RE_LEVEL_YES.test(lv) && (/senior|manager|director|executive|lead|principal/i.test(lv) || !(noexp || fresh || train || oneYr))) no.push('level dari sumber: ' + lv);
  for (const [k, re] of [['tanpa-pengalaman', RE_NOEXP], ['lulusan-baru', RE_FRESH], ['entry', RE_ENTRY], ['pelatihan', RE_TRAIN], ['inggris-dasar', RE_ENG_BASIC], ['inggris-menengah', RE_ENG_MID], ['inggris-lancar', RE_ENG_FLUENT], ['indonesia', RE_INDO], ['tanpa-S1', RE_NODEGREE]]) {
    const c = cut(all, re); if (c) sig.push(`${k}: "${c}"`);
  }
  if (no.length || !yes) return { beg: false, why: '', sig, no };

  // 3) Alasan singkat, urut dari yang paling penting. Maksimal tiga bagian.
  const parts = [];
  if (RE_NOEXP.test(d)) parts.push('nggak perlu pengalaman');
  else if (noexp) parts.push('belum berpengalaman pun boleh');
  else if (fresh) parts.push('lulusan baru boleh melamar');
  else if (intern) parts.push(/trainee/i.test(t) ? 'program trainee' : 'program magang');
  else if (oneYr) parts.push('cukup pengalaman 1 tahun');
  else if (entry) parts.push('ditandai entry level di lowongannya');
  else if (junior) parts.push('posisi junior');
  if (train) parts.push(RE_PAIDTRAIN.test(d) ? 'pelatihannya dibayar' : 'ada pelatihan');
  if (RE_INDO.test(all) || /\b(indonesian|bahasa)\b/i.test(t)) parts.push('pakai bahasa Indonesia');
  if (RE_NODEGREE.test(d)) parts.push('nggak wajib S1');
  if (RE_ENG_BASIC.test(d)) parts.push('cukup bahasa Inggris dasar');
  else if (RE_ENG_MID.test(d)) parts.push('bahasa Inggris menengah cukup');
  let p = parts.slice(0, 3);
  // Kalau minta bahasa Inggris lancar, itu ditulis terakhir supaya pembaca tahu sejak awal.
  if (!RE_ENG_BASIC.test(d) && !RE_ENG_MID.test(d) && RE_ENG_FLUENT.test(d)) p = [...parts.slice(0, 2), 'tapi perlu bahasa Inggris lancar'];
  let why = p.join(', ');
  why = why.charAt(0).toUpperCase() + why.slice(1) + '.';
  return { beg: true, why, sig, no };
}
