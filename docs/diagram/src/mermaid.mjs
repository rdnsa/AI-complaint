/**
 * Renders Mermaid sources in this folder to ../<name>.svg with headless Chrome, as
 * files that also work inside <img>: own size, white background, no HTML labels.
 * Needs internet access (Mermaid comes from jsDelivr).
 *
 *   node docs/diagram/src/mermaid.mjs erd uml-deployment …      (PNG files: npm run docs)
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const names = process.argv.slice(2);
if (!names.length) throw new Error('Sebutkan nama berkas .mmd tanpa ekstensi');
const escape = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const tmp = mkdtempSync(join(tmpdir(), 'kato-mermaid-'));
const page = join(tmp, 'page.html');
writeFileSync(
  page,
  `<!doctype html><meta charset="utf-8"><body style="font-family:Arial">
${names.map((n) => `<pre class="src">${escape(readFileSync(new URL(`${n}.mmd`, import.meta.url), 'utf8'))}</pre>`).join('')}<div id="out"></div>
<script type="module">
import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs';
mermaid.initialize({ startOnLoad: false, theme: 'base', htmlLabels: false, fontFamily: 'Arial, Helvetica, sans-serif',
  flowchart: { htmlLabels: false, useMaxWidth: false, wrappingWidth: 260 }, state: { useMaxWidth: false, titleTopMargin: 20 }, er: { useMaxWidth: false },
  themeVariables: { fontSize: '14px', primaryColor: '#e6f3fe', primaryBorderColor: '#005bab', primaryTextColor: '#111111', lineColor: '#444444', secondaryColor: '#f6f5f4', tertiaryColor: '#fafafa', noteBkgColor: '#fff8e5' } });
let i = 0;
for (const el of document.querySelectorAll('.src')) {
  const { svg } = await mermaid.render('m' + ++i, el.textContent);
  const box = document.createElement('div');
  box.className = 'done';
  box.textContent = svg;
  document.getElementById('out').append(box);
}
</script>`,
);
const dom = execFileSync(
  'google-chrome',
  ['--headless=new', '--disable-gpu', `--user-data-dir=${tmp}/profile`, '--virtual-time-budget=30000', '--dump-dom', pathToFileURL(page).href],
  { maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] },
).toString();
rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });

const svgs = [...dom.matchAll(/<div class="done">([\s\S]*?)<\/div>/g)].map((m) =>
  m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'),
);
if (svgs.length !== names.length) throw new Error(`Mermaid merender ${svgs.length} dari ${names.length} diagram`);
svgs.forEach((svg, i) => {
  const [x, y, w, h] = svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const tag = svg.match(/^<svg[^>]*>/)[0];
  const attrs = tag.slice(4, -1).replace(/ (xmlns|width|height)="[^"]*"/g, '');
  const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}"${attrs}><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/>${svg.slice(tag.length)}\n`;
  writeFileSync(new URL(`../${names[i]}.svg`, import.meta.url), out);
  console.log(`docs/diagram/${names[i]}.svg`);
});
