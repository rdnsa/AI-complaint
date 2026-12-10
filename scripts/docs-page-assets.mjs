/** The stylesheet and the preview dialog of the /docs page (see build-docs-page.mjs). */
const dark = '--canvas:#191919;--page:#222;--ink:#f1efed;--muted:#b3aeaa;--line:#3b3937;--primary:#7cbcf7;--tint:#1d3347;--ok:#16301f;--warn:#3a2c12;--bad:#3d1d18;color-scheme:dark';

export const css = `
:root{--canvas:#f6f5f4;--page:#fff;--ink:#111;--muted:#615d59;--line:#e2dfdc;--primary:#005bab;--tint:#e6f3fe;--ok:#e7f5ec;--warn:#fdf3e0;--bad:#fdeceb;color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){${dark}}}
*{box-sizing:border-box}html{scroll-behavior:smooth}::selection{background:var(--primary);color:var(--page)}
body{margin:0;background:var(--canvas);color:var(--ink);font:16px/1.6 Inter,system-ui,sans-serif}
a{color:var(--primary);text-underline-offset:.15em}:focus-visible{outline:2px solid var(--primary);outline-offset:2px}
header,main,footer{max-width:1180px;margin:auto;padding-inline:max(5vw,16px,env(safe-area-inset-left),env(safe-area-inset-right))}
header{padding-block:48px 28px}h1{font-size:clamp(30px,5vw,44px);line-height:1.15;letter-spacing:-.02em;font-weight:600;margin:0 0 12px;text-wrap:balance}
header p{max-width:68ch;margin:0 0 8px;color:var(--muted)}
.bab{position:sticky;top:0;z-index:2;background:var(--page);border-block:1px solid var(--line)}
.bab div{max-width:1180px;margin:auto;display:flex;gap:4px;overflow-x:auto;padding-inline:max(5vw - 12px,4px)}
.bab a{padding:12px;min-height:44px;white-space:nowrap;color:var(--ink);text-decoration:none;font-size:15px;font-weight:500}.bab a:hover{color:var(--primary);text-decoration:underline}.bab a:focus-visible{outline-offset:-2px}
section{padding-top:56px;scroll-margin-top:16px}h2{font-size:clamp(26px,3.5vw,34px);line-height:1.2;letter-spacing:-.015em;font-weight:600;margin:0 0 16px;text-wrap:balance}
h3{font-size:22px;line-height:1.3;font-weight:600;margin:48px 0 12px;text-wrap:balance}h4{font-size:18px;line-height:1.35;font-weight:600;margin:28px 0 8px}h5{font-size:16px;font-weight:600;margin:20px 0 6px}h3,h4,h5,figure{scroll-margin-top:64px}
p,li{max-width:72ch;overflow-wrap:break-word}p{margin:0 0 12px}ul,ol{margin:0 0 16px;padding-left:24px}li{margin-bottom:6px}
.isi-bab ol{list-style:none;padding:0;margin:0;columns:2 320px;column-gap:32px}.isi-bab li{margin:0;break-inside:avoid}.isi-bab a{display:block;padding:6px 0;font-size:15px;text-decoration:none}.isi-bab a:hover{text-decoration:underline}
code,.mono,.kolom td:first-child{font:.9em/1.5 ui-monospace,monospace;overflow-wrap:anywhere}pre{background:var(--page);border:1px solid var(--line);border-radius:12px;padding:16px;overflow-x:auto;font:14px/1.6 ui-monospace,monospace;margin:12px 0 20px}pre *{font:inherit}
.scroll{overflow-x:auto;background:var(--page);border:1px solid var(--line);border-radius:12px;margin:12px 0 20px}
table{border-collapse:collapse;width:100%;min-width:560px;font-size:15px;line-height:1.5}th,td{text-align:left;vertical-align:top;padding:10px 14px;border-bottom:1px solid var(--line)}table:not(:has(tr>:nth-child(3))){min-width:0}tr:last-child td{border-bottom:0}th{font-weight:600;background:var(--tint)}
td.id,td.no{font-weight:600}td.id{white-space:nowrap}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.catatan,.kutip,.alur,.kartu,.penting,.hasil,.peringatan,.awas,.tolak{border:1px solid var(--line);border-radius:12px;background:var(--page);padding:14px 18px;margin:12px 0 20px}.penting,.hasil{background:var(--ok)}.peringatan,.awas{background:var(--warn)}.tolak{background:var(--bad)}.alur{background:var(--tint)}
:is(.catatan,.kutip,.alur,.kartu,.penting,.hasil,.peringatan,.awas,.tolak)>:first-child{margin-top:0}:is(.catatan,.kutip,.alur,.kartu,.penting,.hasil,.peringatan,.awas,.tolak)>:last-child{margin-bottom:0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:16px;margin:12px 0 20px}.grid>*{margin:0}.angka{font-size:26px;font-weight:600;line-height:1.2}.angka-ket,.kecil{font-size:14px;color:var(--muted)}
.langkah{display:flex;gap:16px;margin:0 0 20px}.langkah>:last-child{flex:1;min-width:0}.langkah h4{margin:2px 0 4px}.nomor{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--tint);font-weight:600}
.tombol{display:inline-block;padding:0 8px;border:1px solid var(--line);border-radius:6px;background:var(--tint);font-size:.92em;font-weight:500}.tombol.netral{background:var(--page)}
.label,.inti,.pendukung{display:inline-block;padding:0 8px;border:1px solid var(--line);border-radius:6px;font-size:14px;font-weight:500}.inti{background:var(--tint)}.cek{list-style:"\\2610\\00a0\\00a0"}
.simbol{display:flex;align-items:center;gap:20px;margin:0 0 16px}.simbol svg{flex:none;width:150px;height:auto;padding:6px;background:#fff;border:1px solid var(--line);border-radius:8px}.simbol div{max-width:72ch}
.unduh{display:flex;flex-wrap:wrap;gap:0 20px;max-width:none;margin:0}.unduh a,.judul{display:inline-flex;align-items:center;min-height:44px;font-size:15px;font-weight:500}
#unduhan table{min-width:0}#unduhan td{vertical-align:middle;padding-block:4px}.berkas img{flex:none;width:120px;height:72px;object-fit:contain;background:#fff;border:1px solid var(--line);border-radius:6px;margin:6px 14px 6px 0}.berkas td:nth-child(n+2){width:1%;white-space:nowrap}.berkas th{white-space:nowrap}
video{display:block;width:100%;max-width:900px;height:auto;background:#000;border-radius:12px}
.langsung{display:flex;gap:8px}.aksi{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:8px;background:var(--page);color:var(--ink);font:500 15px/1.2 Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer}.aksi:hover{border-color:var(--primary)}.aksi[hidden]{display:none}.utama{background:#0069c8;border-color:#0069c8;color:#fff}
dialog{width:min(1200px,calc(100vw - 24px));height:calc(100dvh - 24px);max-width:none;max-height:none;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--page);color:var(--ink)}dialog[open]{display:flex;flex-direction:column}dialog::backdrop{background:rgb(0 0 0/.6)}html:has(dialog[open]){overflow:hidden}
.atas,.bawah{display:flex;align-items:center;gap:8px;padding:12px 16px}.atas{justify-content:space-between}.atas h2{font-size:18px;margin:0}.bawah{flex-wrap:wrap}#unduh{display:flex;flex-wrap:wrap;gap:8px;margin-left:auto}
.isi{flex:1;min-height:0;overflow:auto;background:#fff;color:#111;border-block:1px solid var(--line)}.isi img{display:block;width:100%;height:100%;object-fit:contain}.isi.penuh img{width:auto;height:auto;max-width:none;margin:auto}.isi iframe{display:block;width:100%;height:100%;border:0}.isi p{padding:24px 16px}
figure{margin:16px 0 28px}figcaption{font-size:14px;color:var(--muted);max-width:80ch}.sheet{background:#fff;color:#111;padding:16px;margin:0 0 8px}.sheet>*{display:block;margin:auto;max-width:100%;height:auto}.wide .sheet img{min-width:900px}.besar .sheet img{min-width:1900px}
.shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:20px;margin:20px 0}.shot{margin:0}.shot img{width:100%;max-width:280px;height:auto;border:1px solid var(--line);border-radius:12px;display:block;margin-bottom:8px}
.modul{border-bottom:1px solid var(--line)}.modul summary{min-height:48px;padding:12px 0;font-weight:600;cursor:pointer}.modul summary span{margin-left:8px;color:var(--muted);font-weight:400}.modul summary:hover{color:var(--primary)}
.kasus table{min-width:1120px;font-size:14px}.kasus small{display:block;font-size:13px;font-weight:400;color:var(--muted)}.kasus td{padding:10px}
footer{padding-block:40px;color:var(--muted);font-size:14px}
@media(max-width:700px){.berkas thead{display:none}.berkas,.berkas tbody{display:block}.berkas tr{display:flex;flex-wrap:wrap;gap:0 8px;padding:8px 12px;border-bottom:1px solid var(--line)}#unduhan .berkas td{border:0;padding:4px 0}#unduhan .berkas td:nth-child(n+2){width:auto}.berkas td:first-child{flex:0 0 100%}.berkas .aksi{padding:0 12px}.berkas .judul:has(img){flex-direction:column;align-items:flex-start;padding-bottom:8px}.berkas img{margin-bottom:4px}#unduh{margin-left:0}.sheet img{min-width:640px}.shots{grid-template-columns:1fr 1fr;gap:16px}.simbol{align-items:flex-start}.simbol svg{width:110px}.isi-bab a{padding:10px 0}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
@page{size:A4;margin:16mm 14mm}@page lebar{size:A4 landscape;margin:12mm}@page besar{size:A3 landscape;margin:12mm}
@media print{.unduh,#unduhan{display:none}body{background:#fff;font-size:10.5pt}a{color:inherit;text-decoration:none}.bab{position:static;border:0}.bab div{flex-direction:column;padding:0}.bab a{padding:3px 0;min-height:0}header,main,footer{max-width:none;padding-inline:0}section{break-before:page;padding-top:0}
p,li{max-width:none}h2,h3,h4,h5{break-after:avoid}h3{margin-top:28px}tr,figure,.shot,.langkah,.simbol,.kartu,.catatan,.kutip,.hasil,.tolak,.penting,.awas,.peringatan{break-inside:avoid}table{min-width:0;font-size:9pt}th,td{padding:5px 7px}.scroll{overflow:visible;border-radius:0}pre{white-space:pre-wrap;font-size:8.5pt}.isi-bab a{padding:2px 0;font-size:9.5pt}
#testcase,.lebar{page:lebar}.lebar.besar{page:besar}.lebar h3,.lebar h4{margin-top:0}.lebar figure,figure.wide{margin:0}.sheet{border:0;padding:0}.sheet img{min-width:0!important;width:auto;max-height:205mm}.wide .sheet img{max-height:140mm}.besar .sheet img{max-height:225mm}.modul{border:0}.modul summary{break-after:avoid;list-style:none}.kasus table{min-width:0;font-size:8pt}.kasus small{font-size:7.5pt}.kasus td{padding:4px 6px}.shots{grid-template-columns:repeat(4,1fr);gap:10px}}
`;

export const script = `
const dialog = document.getElementById('pratinjau'), isi = dialog.querySelector('.isi'), zoom = document.getElementById('zoom'), baca = document.getElementById('baca');
document.addEventListener('click', (event) => {
  const link = event.target.closest('a.lihat');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const { title, anchor, files } = link.dataset, href = link.getAttribute('href'), pdf = href.endsWith('.pdf');
  document.getElementById('pratinjau-judul').textContent = title;
  // In a frame, Android downloads a PDF and iPhone shows only its first page.
  const view = document.createElement(!pdf ? 'img' : navigator.pdfViewerEnabled && !matchMedia('(pointer: coarse)').matches ? 'iframe' : 'p');
  if (view.tagName === 'P') view.textContent = 'Browser ini tidak bisa menampilkan PDF di jendela pratinjau. Tekan Baca di halaman untuk melihat isi yang sama, atau unduh PDF-nya.';
  else { view.src = href; view[pdf ? 'title' : 'alt'] = title; }
  isi.replaceChildren(view);
  isi.classList.remove('penuh');
  zoom.hidden = pdf; zoom.textContent = 'Perbesar';
  baca.href = anchor;
  const parts = files.split('|'), buttons = [];
  for (let i = 0; i < parts.length; i += 2) {
    const a = document.createElement('a');
    a.className = 'aksi utama'; a.href = parts[i + 1]; a.download = ''; a.textContent = 'Unduh ' + parts[i];
    buttons.push(a);
  }
  document.getElementById('unduh').replaceChildren(...buttons);
  dialog.showModal();
});
zoom.onclick = () => { zoom.textContent = isi.classList.toggle('penuh') ? 'Paskan ke layar' : 'Perbesar'; };
baca.onclick = document.getElementById('tutup').onclick = () => dialog.close();
dialog.onclick = (event) => { if (event.target === dialog) dialog.close(); };
dialog.onclose = () => isi.replaceChildren();
// Workers static assets answer no range requests, which Safari needs to play a video: give it the whole file instead.
const video = document.querySelector('video');
video.addEventListener('error', async () => { video.src = URL.createObjectURL(await (await fetch(video.src)).blob()); video.play(); }, { once: true });
`;
