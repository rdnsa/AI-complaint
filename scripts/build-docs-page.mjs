/**
 * Builds the public documentation served at /docs: docs/index.html, docs/pdf/ and
 * the PNG copy of every diagram, from the same sources as the PDFs of build-docs.mjs.
 *
 * The sources are complete; the page is public. Every element with class "internal"
 * (default passwords, open security findings) is left out, and so are the manual test
 * cases tied to such a finding. The build stops when something private still got through.
 *
 * Needs the Playwright browser (npx playwright install chromium) and internet access for the font.
 */
import { chromium } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate'; // installed with write-excel-file
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import writeExcelFile from 'write-excel-file/node';
import { css, script } from './docs-page-assets.mjs';

const CHAPTERS = [
  { id: 'prd', short: 'PRD', title: 'Kebutuhan produk (PRD)', source: 'prd' },
  { id: 'bpmn', short: 'BPMN', title: 'Proses bisnis (BPMN)', source: 'penjelasan-diagram' },
  { id: 'dfd', short: 'DFD', title: 'Aliran data (DFD)', source: 'penjelasan-diagram' },
  { id: 'uml', short: 'UML', title: 'Rancangan sistem (UML)', source: 'penjelasan-diagram' },
  { id: 'teknis', short: 'Teknis', title: 'Dokumentasi teknis', source: 'dokumentasi-teknis' },
  { id: 'panduan', short: 'Panduan', title: 'Panduan pengguna', source: 'panduan-umum' },
  { id: 'pengujian', short: 'Pengujian', title: 'Pengujian otomatis', source: 'dokumentasi-testing' },
  { id: 'testcase', short: 'Test case', title: 'Test case manual' },
];
const WORKBOOK = 'docs/qa/test-case-manual-kato-report.xlsx';
const VIDEO = 'video/demo-kato-report.mp4';
const EXCEL = 'pdf/8-testcase.xlsx';

// Findings that are still open and would help an attacker; their test cases spell out how.
const OPEN_FINDINGS = /T-(01|02|03|04|06|07|08|09|10|17)\b/;
const INTERNAL_CASES = new Set(['TC-AKN-030', 'TC-BOT-037', 'TC-KLH-044', 'TC-PUB-024', 'TC-SPL-015', 'TC-UIX-009']);
const PASSWORDS = [/Admin123!/g, /\b123456\b/g];
const staffNames = [...readFileSync('seed/cleaning-areas.sql', 'utf8').matchAll(/\('([A-Z][A-Za-z ]+)'\)/g)].map((m) => m[1]);
if (staffNames.length < 5) throw new Error('Daftar nama petugas di seed/cleaning-areas.sql tidak terbaca');

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const url = (file) => pathToFileURL(`docs/${file}`).href;
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });

// ---------------------------------------------------------------- chapters from the HTML sources
/** Runs in the browser: one source document as numbered sections, cleaned for the page. */
function readSource() {
  document.querySelectorAll('.internal, .sampul, .toc, .kaki, script').forEach((el) => el.remove());
  const rename = (el, tag) => {
    const next = document.createElement(tag);
    for (const { name, value } of el.attributes) next.setAttribute(name, value);
    next.append(...el.childNodes);
    el.replaceWith(next);
  };
  document.querySelectorAll('h4').forEach((el) => rename(el, 'h5'));
  document.querySelectorAll('h3').forEach((el) => rename(el, 'h4'));
  document.querySelectorAll('a[href^="#"]').forEach((el) => el.replaceWith(...el.childNodes));
  document.querySelectorAll('.pecah').forEach((el) => el.classList.remove('pecah'));
  document.querySelectorAll('body [style]').forEach((el) => {
    if (el.closest('svg')) return;
    const width = el.matches('th, td') && el.style.width;
    el.removeAttribute('style');
    if (width) el.style.width = width;
  });
  document.querySelectorAll('.halaman-besar').forEach((el) => {
    const caption = el.querySelector('p');
    if (caption) rename(caption, 'figcaption');
    rename(el, 'figure');
  });
  document.querySelectorAll('figure').forEach((el) => {
    if (el.matches('.shot')) return;
    el.removeAttribute('class');
    const sheet = document.createElement('div');
    sheet.className = 'scroll sheet';
    const drawing = el.querySelector('img, svg');
    drawing.replaceWith(sheet);
    sheet.append(drawing);
    // The caption's own number is set apart from mentions of a figure in the text.
    const caption = el.querySelector('figcaption');
    if (caption) caption.innerHTML = caption.innerHTML.replace(/^\s*Gambar (\d+)\.\s*/, '[[$1]]');
  });
  document.querySelectorAll('table').forEach((table) => {
    const first = table.rows[0];
    if (!table.tHead && first && [...first.cells].every((c) => c.tagName === 'TH')) table.createTHead().append(first);
    const scroll = document.createElement('div');
    scroll.className = 'scroll';
    scroll.tabIndex = 0;
    table.replaceWith(scroll);
    scroll.append(table);
  });
  if (document.querySelectorAll('h2').length !== document.querySelectorAll('body > h2').length) throw new Error('h2 di dalam elemen lain');
  const parts = [];
  for (const node of document.body.childNodes) {
    if (node.nodeName === 'H2') {
      const [, number, title] = node.innerHTML.trim().match(/^(\d+)\.\s+([\s\S]+)$/) ?? [];
      parts.push({ number, title, chapter: node.dataset.bab, html: '' });
    } else if (parts.length) parts.at(-1).html += node.outerHTML ?? (node.nodeType === Node.TEXT_NODE ? node.textContent : '');
  }
  return parts.filter((p) => p.number);
}

const sources = {};
for (const name of new Set(CHAPTERS.map((c) => c.source).filter(Boolean))) {
  await page.goto(url(`${name}.html`));
  sources[name] = await page.evaluate(readSource);
}

// Sections get a new number (chapter.section), and "bagian 7" or "bab 9" in the text follows it.
const places = {};
CHAPTERS.forEach((chapter, i) => {
  chapter.no = i + 1;
  if (!chapter.source) return;
  const split = CHAPTERS.filter((c) => c.source === chapter.source).length > 1;
  chapter.sections = sources[chapter.source].filter((s) => !split || s.chapter === chapter.id);
  if (!chapter.sections.length) throw new Error(`Bab ${chapter.id} kosong: h2 di ${chapter.source}.html perlu data-bab="${chapter.id}"`);
  chapter.sections.forEach((s, k) => {
    s.id = `${chapter.id}-${k + 1}`;
    s.label = `${chapter.no}.${k + 1}`;
    (places[chapter.source] ??= {})[s.number] = s;
  });
});
// Figures are numbered across the whole page too, and "Gambar 14" follows.
const figureNumbers = {};
let figureCount = 0;
for (const c of CHAPTERS) {
  for (const s of c.sections ?? []) {
    for (const [figure] of s.html.matchAll(/<figure>[\s\S]*?<\/figure>/g)) {
      if (!figure.includes('<img')) continue;
      figureCount += 1;
      const old = figure.match(/<figcaption>\[\[(\d+)\]\]/)?.[1];
      if (old) (figureNumbers[c.source] ??= {})[old] = figureCount;
    }
  }
}
const follow = (source, list) =>
  list.replace(/(\d+)((?:\.\d+)?[A-Z]?)\b/g, (_, number, rest) => {
    const to = places[source][number];
    if (!to) throw new Error(`${source}: rujukan ke bagian ${number} tidak ada di halaman`);
    return `<a href="#${to.id}">${to.label}${rest}</a>`;
  });
const LIST = String.raw`\d+(?:\.\d+)?[A-Z]?(?:(?:, dan |, | dan |–)\d+(?:\.\d+)?[A-Z]?)*\b`;
const references = (html, source) => {
  const word = source === 'dokumentasi-teknis' ? '[Bb]ab' : '[Bb]agian';
  return html
    .replace(new RegExp(String.raw`(dokumentasi-testing\.html<\/\w+>,? )bagian (${LIST})`, 'g'), (_, lead, list) => `${lead}bagian ${follow('dokumentasi-testing', list)}`)
    .replace(/>[^<]+/g, (text) =>
      text
        .replace(/\bGambar (\d+)\b/g, (_, old) => {
          const no = figureNumbers[source]?.[old];
          if (!no) throw new Error(`${source}: Gambar ${old} tidak ada di halaman`);
          return `<a href="#gambar-${no}">Gambar ${no}</a>`;
        })
        .replace(new RegExp(String.raw`\b(${word}) (${LIST})`, 'g'), (_, w, list) => `${w[0] === 'B' ? 'Bagian' : 'bagian'} ${follow(source, list)}`),
    );
};

// ---------------------------------------------------------------- test cases from the workbook
const sheetXml = strFromU8(unzipSync(readFileSync(WORKBOOK))['xl/worksheets/sheet3.xml']);
const sheet = await page.evaluate((xml) => {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  return [...doc.getElementsByTagName('row')].map((row) =>
    Object.fromEntries(
      [...row.getElementsByTagName('c')].map((c) => [
        c.getAttribute('r').replace(/\d+/, ''),
        [...c.getElementsByTagName('t')].map((t) => t.textContent).join('') || (c.getElementsByTagName('v')[0]?.textContent ?? ''),
      ]),
    ),
  );
}, sheetXml);
const headerAt = sheet.findIndex((r) => r.A === 'ID');
const HEADERS = { A: 'ID', B: 'Modul', C: 'Fitur / skenario', D: 'Tipe', E: 'Prioritas', F: 'Peran', G: 'Cara uji', H: 'Prasyarat', I: 'Langkah', J: 'Data uji', K: 'Hasil yang diharapkan', L: 'Temuan terkait', M: 'Status' };
for (const [column, name] of Object.entries(HEADERS)) if (sheet[headerAt]?.[column] !== name) throw new Error(`Kolom ${column} di ${WORKBOOK} bukan "${name}"`);
const automated = new Set(
  readdirSync('e2e', { recursive: true })
    .filter((f) => f.endsWith('.spec.ts'))
    .flatMap((f) => readFileSync(`e2e/${f}`, 'utf8').match(/TC-[A-Z]+-\d+/g) ?? []),
);
const hide = (text = '') => PASSWORDS.reduce((s, p) => s.replace(p, '(password akun uji)'), text);
const cases = sheet
  .slice(headerAt + 1)
  .filter((r) => /^TC-/.test(r.A ?? '') && r.M !== 'Tidak berlaku' && !OPEN_FINDINGS.test(Object.values(r).join(' ')) && !INTERNAL_CASES.has(r.A))
  .map((r) => ({
    id: r.A, module: r.B, scenario: hide(r.C), type: r.D, priority: r.E, role: r.F, how: r.G,
    before: hide(r.H), steps: hide(r.I), data: hide(r.J), expected: hide(r.K), auto: automated.has(r.A) ? 'Ya' : 'Tidak',
  }));
const modules = Map.groupBy(cases, (c) => c.module);
const lines = (text) => (text && text !== '–' ? escape(text).replace(/\n/g, '<br>') : '');
const testcase = CHAPTERS.at(-1);
testcase.html = `<p>Ada ${cases.length} kasus uji dalam ${modules.size} modul. Kolom Otomatis menandai ${cases.filter((c) => c.auto === 'Ya').length} kasus yang juga dijalankan oleh <a href="#pengujian">pengujian otomatis</a>; sisanya diuji dengan tangan. Kasus uji internal tidak dimuat di halaman ini.</p>
<p>Untuk mencatat hasil uji, <a href="${EXCEL}" download>unduh versi Excel</a>. Di dalamnya ada kolom status, hasil aktual, penguji, dan tanggal uji.</p>
${[...modules]
  .map(
    ([name, list]) => `<details class="modul"><summary>${escape(name)} <span>${list.length} kasus</span></summary><div class="scroll kasus" tabindex="0"><table><thead><tr><th>ID</th><th>Skenario</th><th>Prasyarat</th><th>Langkah</th><th>Data uji</th><th>Hasil yang diharapkan</th><th>Otomatis</th></tr></thead><tbody>${list
      .map((c) => `<tr><td class="id">${c.id}<small>${c.priority}, ${c.type.toLowerCase()}</small></td><td>${lines(c.scenario)}<small>${escape(c.role)}, ${escape(c.how)}</small></td><td>${lines(c.before)}</td><td>${lines(c.steps)}</td><td>${lines(c.data)}</td><td>${lines(c.expected)}</td><td>${c.auto}</td></tr>`)
      .join('')}</tbody></table></div></details>`,
  )
  .join('\n')}`;

// ---------------------------------------------------------------- figures and their files
const images = [];
/** A PNG at twice the size next to the SVG, sharp enough for Word and slides. */
async function png(file) {
  const [, width, height] = readFileSync(`docs/${file}`, 'utf8').match(/<svg[^>]*?\bwidth="([\d.]+)[^"]*"[^>]*?\bheight="([\d.]+)/) ?? [];
  if (!width) throw new Error(`${file} tidak punya width dan height`);
  const size = { width: Math.ceil(width), height: Math.ceil(height) };
  const out = file.replace(/\.svg$/, '.png');
  await page.setViewportSize(size);
  await page.goto(url(file));
  await page.screenshot({ path: `docs/${out}` });
  return { out, ...size };
}
const direct = (g, cls = '') => g.files.map(([kind, file]) => `<a class="${cls}" href="${file}" download aria-label="Unduh ${escape(g.title)}, ${kind}">${cls ? '' : 'Unduh '}${kind}</a>`).join('');
// Opens the preview dialog; without JavaScript it opens the file in a new tab.
const view = (g, label, cls = '') =>
  `<a class="lihat ${cls}" href="${g.thumb}" target="_blank" data-title="${escape(g.title)}" data-anchor="${g.anchor}" data-files="${g.files.flat().join('|')}"${label === 'Lihat' ? ` aria-label="Lihat ${escape(g.title)}"` : ''}>${label}</a>`;

async function figures(html) {
  let out = '';
  let at = 0;
  for (const m of html.matchAll(/<figure( class="shot")?>([\s\S]*?)<\/figure>/g)) {
    out += html.slice(at, m.index);
    at = m.index + m[0].length;
    const [, src] = m[2].match(/<img[^>]*src="([^"]+)"/) ?? [];
    const [, alt] = m[2].match(/<img[^>]*alt="([^"]+)"/) ?? [];
    const caption = (m[2].match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1] ?? '').replace(/^\[\[\d+\]\]/, '').trim();
    if (m[1]) {
      const g = { title: `Layar: ${alt}`, anchor: `#layar-${images.length}`, thumb: src, files: [['PNG', src]] };
      images.push(g);
      out += `<figure class="shot" id="${g.anchor.slice(1)}"><img src="${src}" alt="${alt}" width="412" height="839" loading="lazy"><figcaption>${caption}</figcaption><p class="unduh">${view(g, 'Lihat')}${direct(g)}</p></figure>`;
      continue;
    }
    if (!src) {
      out += `<figure>${m[2]}</figure>`;
      continue;
    }
    const { out: image, width, height } = await png(src);
    const no = images.filter((g) => g.anchor.startsWith('#gambar')).length + 1;
    const bpmn = src.replace(/\.svg$/, '.bpmn');
    const g = { title: alt, anchor: `#gambar-${no}`, thumb: src, files: [['SVG', src], ['PNG', image], ...(existsSync(`docs/${bpmn}`) ? [['BPMN', bpmn]] : [])] };
    images.push(g);
    const shape = width / height > 1.25 ? (width > 2000 ? 'wide besar' : 'wide') : '';
    out += `<figure id="gambar-${no}" class="${shape}"><div class="scroll sheet" tabindex="0"><img src="${src}" alt="${alt}" width="${width}" height="${height}" loading="lazy"></div><figcaption>Gambar ${no}. ${caption || `${alt}.`}</figcaption><p class="unduh">${view(g, 'Lihat')}${direct(g)}</p></figure>`;
  }
  return out + html.slice(at);
}

for (const c of CHAPTERS) {
  if (!c.sections) continue;
  c.html = `<nav class="isi-bab" aria-label="Isi bab ${c.no}"><ol>${c.sections.map((s) => `<li><a href="#${s.id}">${s.label} ${s.title.replace(/<[^>]+>/g, '')}</a></li>`).join('')}</ol></nav>`;
  for (const s of c.sections) {
    const html = s.html.replace(new RegExp(String.raw`(<h4[^>]*>)${s.number}\.(\d+) `, 'g'), `$1${s.label}.$2 `);
    c.html += `<h3 id="${s.id}">${s.label} ${s.title}</h3>${await figures(references(html, c.source))}`;
  }
  // In the PDF a wide figure gets a landscape page; its heading, lead-in and the list below move with it.
  c.html = c.html.replace(/((?:<h[34][^>]*>(?:(?!<\/h[34]>)[\s\S])*<\/h[34]>\s*)(?:<p>(?:(?!<\/p>)[\s\S])*<\/p>\s*)*)(<figure id="[^"]*" class="(wide(?: besar)?)">[\s\S]*?<\/figure>(?:\s*<ul>[\s\S]*?<\/ul>)?)/g, '<div class="lebar $3">$1$2</div>');
}

// ---------------------------------------------------------------- page, PDFs, workbook
const today = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' }).format(new Date());
const FONT = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap">';
const body = CHAPTERS.map((c) => `<section id="${c.id}"><h2>${c.no}. ${c.title}</h2>${c.html}</section>`).join('\n');
const html = (top) => `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dokumentasi Kato Report</title>
<meta name="description" content="Dokumentasi Kato Report: kebutuhan produk, BPMN, DFD, UML, dokumentasi teknis, panduan pengguna, pengujian, dan test case.">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
${FONT}
<style>${css}</style></head><body>
<header><h1>Dokumentasi Kato Report</h1><p>Sistem pelaporan kebersihan kampus berbasis AI di UPI Kampus Tasikmalaya. Dokumen ini memuat kebutuhan produk, proses bisnis, rancangan, dokumentasi teknis, panduan pengguna, hasil pengujian, dan test case.</p><p>Diperbarui ${today}, mengikuti sistem yang berjalan di <a href="https://ai-complaint.yvrtz.workers.dev/">ai-complaint.yvrtz.workers.dev</a>.</p></header>
<nav class="bab" aria-label="Daftar bab"><div>${top && '<a href="#unduhan">Unduhan</a>'}${CHAPTERS.map((c) => `<a href="#${c.id}">${c.no}. ${c.short}</a>`).join('')}</div></nav>
<main>${top}${body}</main>
<footer>Dokumentasi Kato Report, ${today}</footer></body></html>`;

rmSync('docs/pdf', { recursive: true, force: true });
mkdirSync('docs/pdf');
const printable = 'docs/.cetak.html';
const print = async (file, style = '') => {
  writeFileSync(
    printable,
    html('').replace('<html lang="id">', '<html lang="id" data-theme="light">').replaceAll('<details class="modul">', '<details class="modul" open>').replaceAll(' loading="lazy"', '').replace('</style>', `${style}</style>`),
  );
  await page.goto(url('.cetak.html'), { waitUntil: 'networkidle' });
  await page.pdf({ path: `docs/${file}`, preferCSSPageSize: true, printBackground: true, outline: true, tagged: true });
};
const pdfs = [['Dokumentasi lengkap', 'pdf/dokumentasi-kato-report.pdf', '#prd'], ...CHAPTERS.map((c) => [`${c.no}. ${c.title}`, `pdf/${c.no}-${c.id}.pdf`, `#${c.id}`])];
await print(pdfs[0][1]);
for (const c of CHAPTERS) await print(pdfs[c.no][1], `@media print{header,nav.bab,footer,section:not(#${c.id}){display:none}section{break-before:auto}}`);
rmSync(printable);

// The last four columns are for whoever runs the cases.
const COLUMNS = [['ID', 'id', 13], ['Modul', 'module', 24], ['Skenario', 'scenario', 32], ['Tipe', 'type', 10], ['Prioritas', 'priority', 9], ['Peran', 'role', 14], ['Cara uji', 'how', 9], ['Prasyarat', 'before', 30], ['Langkah', 'steps', 48], ['Data uji', 'data', 28], ['Hasil yang diharapkan', 'expected', 52], ['Otomatis', 'auto', 10], ['Status', '', 13], ['Hasil aktual', '', 30], ['Penguji', '', 16], ['Tanggal uji', '', 13]];
await writeExcelFile(
  [
    COLUMNS.map(([value]) => ({ value, fontWeight: 'bold', backgroundColor: '#e6f3fe', alignVertical: 'top' })),
    ...cases.map((c) => COLUMNS.map(([, key]) => ({ value: key ? c[key] ?? '' : '', type: String, wrap: true, alignVertical: 'top' }))),
  ],
  { columns: COLUMNS.map(([, , width]) => ({ width })), stickyRowsCount: 1, sheet: 'Test case' },
).toFile(`docs/${EXCEL}`);

const size = (file) => `${(statSync(`docs/${file}`).size / 1e6).toFixed(1).replace('.', ',')} MB`;
const rows = (list, label) => `<div class="scroll"><table class="berkas"><thead><tr><th>${label}</th><th>Pratinjau</th><th>Unduh langsung</th></tr></thead><tbody>${list
  .map((g) => `<tr><td>${view(g, `${g.thumb.endsWith('.pdf') ? '' : `<img src="${g.thumb}" alt="" width="120" height="72" loading="lazy">`}${escape(g.title)}`, 'judul')}</td><td>${view(g, 'Lihat', 'aksi')}</td><td><div class="langsung">${direct(g, 'aksi')}</div></td></tr>`)
  .join('')}</tbody></table></div>`;
const site = html(`<section id="unduhan"><h2>Lihat dan unduh</h2><p>Tekan Lihat untuk membuka pratinjau, atau tekan nama format (misalnya PDF) untuk langsung mengunduh.</p>
<h3>Video demo</h3><p>Alur lengkap dari keluhan pelapor, pekerjaan petugas, sampai dashboard supervisor. Nama dan data di video ini contoh.</p>
<video controls preload="none" playsinline poster="video/poster.jpg" width="1920" height="1080" src="${VIDEO}"></video><p class="unduh"><a href="${VIDEO}" download>Unduh video, MP4 (${size(VIDEO)})</a></p>
<h3>Dokumen</h3>${rows(pdfs.map(([title, file, anchor]) => ({ title, anchor, thumb: file, files: [[`PDF (${size(file)})`, file], ...(anchor === '#testcase' ? [['Excel', EXCEL]] : [])] })), 'Dokumen')}
<h3>Gambar</h3><p>Pilih PNG untuk Word dan PowerPoint, SVG untuk Figma dan cetak besar, atau BPMN untuk mengedit alurnya di bpmn.io.</p>${rows(images, 'Gambar')}</section>
<dialog id="pratinjau" aria-labelledby="pratinjau-judul"><div class="atas"><h2 id="pratinjau-judul"></h2><button type="button" class="aksi" id="tutup">Tutup</button></div><div class="isi" tabindex="0" aria-label="Isi pratinjau"></div><div class="bawah"><button type="button" class="aksi" id="zoom">Perbesar</button><a class="aksi" id="baca">Baca di halaman</a><span id="unduh"></span></div></dialog>
<script>${script}</script>`);

// ---------------------------------------------------------------- checks before anything is published
const published = [site, JSON.stringify(cases), ...images.flatMap((g) => g.files).filter(([, f]) => /\.(svg|bpmn)$/.test(f)).map(([, f]) => readFileSync(`docs/${f}`, 'utf8'))].join('\n');
const text = published.replace(/<[^>]+>/g, ' ');
const leaks = [...PASSWORDS, OPEN_FINDINGS, /adm-0001/, /@upi\.edu/, ...staffNames.map((n) => new RegExp(String.raw`\b${n.split(' ')[0] === 'Muhammad' ? n : n.split(' ')[0]}\b`, 'i'))]
  .map((p) => [p, text.search(p)])
  .filter(([, i]) => i >= 0)
  .map(([p, i]) => `${p}: …${text.slice(Math.max(0, i - 60), i + 40).replace(/\s+/g, ' ')}…`);
if (leaks.length) throw new Error(`Isi yang tidak boleh terbit masih ada:\n${leaks.join('\n')}`);
for (const [, file] of site.matchAll(/(?:href|src|poster)="((?:pdf|diagram|bpmn|layar|video)\/[^"]+)"/g)) if (!existsSync(`docs/${file}`)) throw new Error(`Berkas tidak ada: docs/${file}`);
const ids = new Set([...site.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
for (const [, id] of site.matchAll(/(?:href|data-anchor)="#([^"]+)"/g)) if (!ids.has(id)) throw new Error(`Tautan ke #${id} tidak punya tujuan`);
if (statSync(`docs/${VIDEO}`).size > 25 * 2 ** 20) throw new Error('Video melewati batas 25 MiB per berkas aset Workers');

writeFileSync('docs/index.html', site);
await browser.close();
console.log(`docs/index.html ${Math.round(site.length / 1024)} KB, ${images.length} gambar, ${cases.length} test case, ${pdfs.length} PDF`);
