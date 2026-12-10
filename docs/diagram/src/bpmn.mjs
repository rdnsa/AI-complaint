/**
 * The BPMN diagrams in docs/bpmn/. One model gives both the drawing (.svg) and a
 * .bpmn file that opens in bpmn.io, so the two cannot drift apart.
 *
 *   node docs/diagram/src/bpmn.mjs      (PNG files: npm run docs)
 *
 * A node is [id, type, x, y, text, options]; an edge is [from, to, {s, e: the sides
 * it leaves and enters by, via, label, at}]. Coordinates are set by hand.
 */
import { writeFileSync } from 'node:fs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function wrap(text, max) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last && `${last} ${word}`.length > max) lines.push(word);
    else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  }
  return lines;
}

const label = (x, y, lines, { anchor = "middle", size = 12, weight = 400, halo = false, fill = "#111" } = {}) =>
  lines
    .map((l, i) => `<text x="${x}" y="${y + i * (size + 3)}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}"${halo ? ' paint-order="stroke" stroke="#fff" stroke-width="5"' : ""}>${esc(l)}</text>`)
    .join("");

const svg = (w, h, title, body, id) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}" font-family="Inter, Arial, sans-serif"><defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#333"/></marker><marker id="${id}o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" orient="auto"><path d="M1 1L9 5L1 9" fill="none" stroke="#333"/></marker></defs><rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;

// BPMN ------------------------------------------------------------------------------------

const TW = 130;
const TH = 64;
const HEAD = 36;
const half = (n) => (n.t === "gw" ? [25, 25] : n.t === "task" || n.t === "service" || n.t === "user" ? [TW / 2, TH / 2] : [18, 18]);
const port = (n, side) => {
  const [w, h] = half(n);
  return { l: [n.x - w, n.y], r: [n.x + w, n.y], t: [n.x, n.y - h], b: [n.x, n.y + h] }[side];
};

function route(a, b, { s = "r", e = "l", via } = {}) {
  const p = port(a, s);
  const q = port(b, e);
  const horizontal = (d) => d === "l" || d === "r";
  if (horizontal(s) && horizontal(e)) {
    if (p[1] === q[1] && via === undefined) return [p, q];
    const x = via ?? (p[0] + q[0]) / 2;
    return [p, [x, p[1]], [x, q[1]], q];
  }
  if (!horizontal(s) && !horizontal(e)) {
    if (p[0] === q[0] && via === undefined) return [p, q];
    const y = via ?? (p[1] + q[1]) / 2;
    return [p, [p[0], y], [q[0], y], q];
  }
  return [p, horizontal(s) ? [q[0], p[1]] : [p[0], q[1]], q];
}

function model({ id, name, w, lanes, nodes, edges }) {
  let y = 0;
  const placed = lanes.map(([laneName, h]) => ({ laneName, h, y: (y += h) - h }));
  const byId = new Map(nodes.map(([nid, t, x, ny, text, o = {}]) => [nid, { id: nid, t, x, y: ny, text, ...o }]));
  const flows = edges.map(([from, to, o = {}], i) => ({ id: `f${i}`, from, to, o, points: route(byId.get(from), byId.get(to), o) }));
  return { id, name, w, h: y, lanes: placed, nodes: [...byId.values()], flows };
}

function bpmnSvg(m) {
  const ar = `a-${m.id}`;
  let out = "";
  m.lanes.forEach((l, i) => {
    out += `<rect x="0.5" y="${l.y + 0.5}" width="${m.w - 1}" height="${l.h - 1}" fill="${i % 2 ? "#fafafa" : "#fff"}" stroke="#777"/><rect x="0.5" y="${l.y + 0.5}" width="${HEAD}" height="${l.h - 1}" fill="#eef4fa" stroke="#777"/>`;
    out += `<text transform="translate(${HEAD / 2 + 5} ${l.y + l.h / 2}) rotate(-90)" text-anchor="middle" font-size="13" font-weight="600" fill="#111">${esc(l.laneName)}</text>`;
  });
  for (const f of m.flows) out += `<polyline points="${f.points.map((p) => p.join(",")).join(" ")}" fill="none" stroke="#333" stroke-width="1.3" marker-end="url(#${ar})"/>`;
  for (const n of m.nodes) {
    const { x, y, t } = n;
    if (t === "gw") {
      out += `<path d="M${x} ${y - 25}L${x + 25} ${y}L${x} ${y + 25}L${x - 25} ${y}z" fill="#fff8e5" stroke="#8a5a00" stroke-width="1.4"/><path d="M${x - 7} ${y - 7}L${x + 7} ${y + 7}M${x + 7} ${y - 7}L${x - 7} ${y + 7}" stroke="#8a5a00" stroke-width="2.4"/>`;
      const lines = wrap(n.text, 16);
      const [dx, dy, anchor] = n.lp ?? [0, -32 - (lines.length - 1) * 15, "middle"];
      out += label(x + dx, y + dy, lines, { anchor, weight: 600, halo: true });
    } else if (half(n)[0] === TW / 2) {
      const lines = wrap(n.text, 19);
      const auto = t === "service";
      out += `<rect x="${x - TW / 2}" y="${y - TH / 2}" width="${TW}" height="${TH}" rx="9" fill="${auto ? "#e6f3fe" : "#fff"}" stroke="${auto ? "#005bab" : "#333"}" stroke-width="1.3"/>`;
      out += label(x, y + 4 - ((lines.length - 1) * 15) / 2, lines);
    } else {
      const end = t.startsWith("end");
      out += `<circle cx="${x}" cy="${y}" r="18" fill="#fff" stroke="${end ? "#b3200d" : t === "error" ? "#8a5a00" : "#1d7a3e"}" stroke-width="${end ? 3.4 : 1.6}"/>`;
      if (t === "error") out += `<circle cx="${x}" cy="${y}" r="14.5" fill="none" stroke="#8a5a00"/><path d="M${x - 7} ${y + 6}L${x - 2} ${y - 6}L${x + 2} ${y + 2}L${x + 7} ${y - 6}L${x + 3} ${y + 7}L${x - 2} ${y}z" fill="none" stroke="#8a5a00"/>`;
      if (t === "timer") out += `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#1d7a3e"/><path d="M${x} ${y - 8}V${y}H${x + 6}" fill="none" stroke="#1d7a3e" stroke-width="1.4"/>`;
      if (t === "msg" || t === "endmsg") out += `<path d="M${x - 9} ${y - 6}h18v12h-18zl9 7l9-7" fill="${end ? "#b3200d" : "#fff"}" stroke="${end ? "#fff" : "#1d7a3e"}"/>`;
      const [dx, dy, anchor] = n.lp ?? [0, 33, "middle"];
      out += label(x + dx, y + dy, wrap(n.text, n.lw ?? 18), { anchor, halo: true });
    }
  }
  for (const f of m.flows) {
    if (!f.o.label) continue;
    const [p] = f.points;
    const s = f.o.s ?? "r";
    const at = f.o.at ?? { r: [p[0] + 6, p[1] - 6, "start"], l: [p[0] - 6, p[1] - 6, "end"], b: [p[0] + 7, p[1] + 16, "start"], t: [p[0] + 7, p[1] - 8, "start"] }[s];
    out += label(at[0], at[1], wrap(f.o.label, 22), { anchor: at[2] ?? "start", halo: true, fill: "#005bab", weight: 600 });
  }
  return svg(m.w, m.h, m.name, out, ar);
}

function bpmnXml(m) {
  const tag = { start: "startEvent", msg: "startEvent", timer: "startEvent", end: "endEvent", endmsg: "endEvent", error: "boundaryEvent", gw: "exclusiveGateway", task: "manualTask", user: "userTask", service: "serviceTask" };
  const def = { msg: "<messageEventDefinition/>", endmsg: "<messageEventDefinition/>", timer: "<timerEventDefinition/>", error: "<errorEventDefinition/>" };
  const laneOf = (n) => m.lanes.findIndex((l) => n.y >= l.y && n.y < l.y + l.h);
  const bounds = (x, y, w, h) => `<dc:Bounds x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const refs = (n) =>
    m.flows.filter((f) => f.to === n.id).map((f) => `<incoming>${f.id}</incoming>`).join("") + m.flows.filter((f) => f.from === n.id).map((f) => `<outgoing>${f.id}</outgoing>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<definitions xmlns="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" id="defs_${m.id}" targetNamespace="https://ai-complaint.yvrtz.workers.dev/bpmn">
<collaboration id="collab"><participant id="pool" name="${esc(m.name)}" processRef="process"/></collaboration>
<process id="process" isExecutable="false">
<laneSet id="lanes">${m.lanes.map((l, i) => `<lane id="lane${i}" name="${esc(l.laneName)}">${m.nodes.filter((n) => laneOf(n) === i).map((n) => `<flowNodeRef>${n.id}</flowNodeRef>`).join("")}</lane>`).join("")}</laneSet>
${m.nodes.map((n) => `<${tag[n.t]} id="${n.id}" name="${esc(n.text)}"${n.on ? ` attachedToRef="${n.on}"` : ""}>${refs(n)}${def[n.t] ?? ""}</${tag[n.t]}>`).join("\n")}
${m.flows.map((f) => `<sequenceFlow id="${f.id}" sourceRef="${f.from}" targetRef="${f.to}"${f.o.label ? ` name="${esc(f.o.label)}"` : ""}/>`).join("\n")}
</process>
<bpmndi:BPMNDiagram id="diagram"><bpmndi:BPMNPlane id="plane" bpmnElement="collab">
<bpmndi:BPMNShape id="pool_di" bpmnElement="pool" isHorizontal="true">${bounds(-30, 0, m.w + 30, m.h)}</bpmndi:BPMNShape>
${m.lanes.map((l, i) => `<bpmndi:BPMNShape id="lane${i}_di" bpmnElement="lane${i}" isHorizontal="true">${bounds(0, l.y, m.w, l.h)}</bpmndi:BPMNShape>`).join("\n")}
${m.nodes.map((n) => { const [w, h] = half(n); return `<bpmndi:BPMNShape id="${n.id}_di" bpmnElement="${n.id}"${n.t === "gw" ? ' isMarkerVisible="true"' : ""}>${bounds(n.x - w, n.y - h, w * 2, h * 2)}</bpmndi:BPMNShape>`; }).join("\n")}
${m.flows.map((f) => `<bpmndi:BPMNEdge id="${f.id}_di" bpmnElement="${f.id}">${f.points.map(([x, y]) => `<di:waypoint x="${x}" y="${y}"/>`).join("")}</bpmndi:BPMNEdge>`).join("\n")}
</bpmndi:BPMNPlane></bpmndi:BPMNDiagram></definitions>
`;
}

const models = [
  model({
    id: 'as-is', name: 'Proses sebelum Kato Report (as-is)', w: 1130,
    lanes: [['Warga kampus', 130], ['Petugas', 130], ['Supervisor', 150]],
    nodes: [
      ['p0', 'start', 85, 60, 'Mulai'], ['p1', 'task', 210, 60, 'Menemukan lokasi kotor atau rusak'], ['p2', 'task', 380, 60, 'Tidak tahu harus melapor ke siapa'],
      ['p3', 'task', 550, 60, 'Membiarkan kondisinya'], ['p4', 'end', 710, 60, 'Tidak tercatat'],
      ['c0', 'start', 85, 190, 'Mulai bertugas', { lw: 10 }], ['c1', 'task', 210, 190, 'Mengerjakan tugas harian'], ['c2', 'task', 380, 190, 'Memotret pekerjaan'], ['c3', 'task', 550, 190, 'Mengirim foto lewat WhatsApp'],
      ['m1', 'task', 550, 330, 'Menerima foto di WhatsApp'], ['m2', 'task', 720, 330, 'Melihat foto tanpa tahu kapan diambil'], ['m3', 'task', 890, 330, 'Menilai kerja tanpa rekap per lokasi'], ['m4', 'end', 1050, 330, 'Selesai'],
    ],
    edges: [['p0', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'p4'], ['c0', 'c1'], ['c1', 'c2'], ['c2', 'c3'], ['c3', 'm1', { s: 'b', e: 't' }], ['m1', 'm2'], ['m2', 'm3'], ['m3', 'm4']],
  }),
  model({
    id: 'to-be', name: 'Proses Kato Report secara keseluruhan (to-be)', w: 2270,
    lanes: [['Pelapor', 150], ['Sistem Kato Report', 350], ['Petugas', 420], ['Supervisor', 330]],
    nodes: [
      ['s', 'start', 85, 80, 'Menemukan masalah', { lw: 10 }], ['a1', 'user', 210, 80, 'Memindai QR atau memilih lokasi'], ['a2', 'user', 380, 80, 'Menulis keluhan dan memotret dengan kamera'],
      ['b1', 'service', 380, 230, 'Menyimpan keluhan, tampil di daftar petugas'], ['b2', 'service', 550, 230, 'Analisis AI: jenis, prioritas, tindakan'], ['x1', 'error', 505, 262, 'AI gagal: keluhan tetap tampil tanpa label', { on: 'b2', lp: [-26, 24, 'end'], lw: 18 }],
      ['t', 'timer', 85, 400, 'Setiap hari 17.00 WIB', { lw: 12 }], ['r1', 'service', 230, 400, 'AI menyusun ringkasan harian'], ['e0', 'end', 380, 400, 'Ringkasan tersimpan', { lw: 11 }],
      ['p0', 'start', 600, 700, 'Mulai bertugas', { lw: 10 }], ['p1', 'user', 740, 700, 'Masuk dengan akun petugas'], ['g1', 'gw', 900, 700, 'Pekerjaan?', { lp: [34, 4, 'start'] }],
      ['p2', 'user', 1070, 610, 'Mengklaim atau mengambil alih keluhan'], ['p3', 'task', 1240, 610, 'Membersihkan atau memperbaiki lokasi'], ['p4', 'user', 1410, 610, 'Memotret bukti dengan kamera'],
      ['c1', 'service', 1410, 400, 'AI mendeskripsikan foto bukti'], ['g2', 'gw', 1580, 610, 'Foto sudah baik?', { lp: [34, -24, 'start'] }], ['c2', 'service', 1750, 230, 'Menyimpan bukti, status Selesai'],
      ['a3', 'user', 1750, 80, 'Melihat status Selesai ditangani'], ['e1', 'end', 1910, 80, 'Selesai'],
      ['d1', 'user', 1070, 800, 'Memilih lokasi, memotret satu tugas harian'], ['d2', 'user', 1240, 800, 'Mengirim foto, catatan, dan posisi GPS'],
      ['c3', 'service', 1930, 400, 'Memeriksa umur dan pemakaian foto'], ['g3', 'gw', 2080, 400, 'Foto sah?', { lp: [34, 4, 'start'] }], ['c4', 'service', 2080, 230, 'Menyimpan tugas, menandai yang di luar kampus'], ['e2', 'end', 2220, 230, 'Tugas tercatat', { lw: 8 }],
      ['v0', 'start', 85, 1090, 'Perlu memantau', { lw: 10 }], ['v1', 'user', 230, 1090, 'Masuk ke dashboard'], ['g4', 'gw', 400, 1090, 'Pilih kegiatan', { lp: [-8, -34, 'end'] }],
      ['v3', 'user', 640, 995, 'Membaca ringkasan, grafik, rekap, dan log'], ['e3', 'end', 820, 995, 'Selesai', { lp: [26, 4, 'start'] }], ['v4', 'user', 640, 1090, 'Memeriksa keluhan yang selesai'], ['v5', 'user', 640, 1185, 'Mengelola akun, uraian tugas, dan QR'],
      ['g5', 'gw', 820, 1090, 'Penutupan benar?', { lp: [0, -32, 'middle'] }], ['v6', 'user', 1010, 1090, 'Membuka kembali keluhan'], ['e4', 'end', 1010, 1185, 'Selesai', { lp: [26, 4, 'start'] }],
    ],
    edges: [['s', 'a1'], ['a1', 'a2'], ['a2', 'b1', { s: 'b', e: 't' }], ['b1', 'b2'], ['b2', 'p1', { s: 'r', e: 't', label: 'Keluhan terbuka' }], ['x1', 'p1', { s: 'b', e: 't', via: 480 }],
      ['t', 'r1'], ['r1', 'e0'], ['p0', 'p1'], ['p1', 'g1'], ['g1', 'p2', { s: 't', e: 'l', label: 'Keluhan', at: [908, 602, 'start'] }], ['p2', 'p3'], ['p3', 'p4'], ['p4', 'c1', { s: 't', e: 'b' }], ['c1', 'g2', { s: 'r', e: 't' }],
      ['g2', 'p4', { s: 'b', e: 'b', via: 690, label: 'Foto ulang', at: [1495, 683, 'middle'] }], ['g2', 'c2', { s: 'r', e: 'b', label: 'Kirim' }], ['c2', 'a3', { s: 't', e: 'b' }], ['a3', 'e1'],
      ['g1', 'd1', { s: 'b', e: 'l', label: 'Tugas harian', at: [892, 792, 'end'] }], ['d1', 'd2'], ['d2', 'c3', { s: 'r', e: 'b' }], ['c3', 'g3'], ['g3', 'c4', { s: 't', e: 'b', label: 'Ya', at: [2088, 320, 'start'] }], ['c4', 'e2'],
      ['g3', 'd1', { s: 'b', e: 'b', via: 880, label: 'Tidak: ambil foto baru', at: [1500, 873, 'middle'] }],
      ['v0', 'v1'], ['v1', 'g4'], ['g4', 'v3', { s: 't', e: 'l', label: 'Memantau', at: [410, 988, 'start'] }], ['v3', 'e3'], ['g4', 'v4', { label: 'Memeriksa' }], ['g4', 'v5', { s: 'b', e: 'l', label: 'Mengelola', at: [410, 1178, 'start'] }],
      ['v4', 'g5'], ['g5', 'v6', { label: 'Tidak' }], ['g5', 'e4', { s: 'b', e: 'l', label: 'Ya' }], ['v5', 'e4'], ['v6', 'p1', { s: 't', e: 'b', via: 945, label: 'Kembali ke petugas', at: [875, 938, 'middle'] }]],
  }),
  model({
    id: 'to-be-1-keluhan', name: 'To-be 1: keluhan dari laporan sampai selesai', w: 1840,
    lanes: [['Pelapor', 150], ['Sistem Kato Report', 330], ['Petugas', 270]],
    nodes: [
      ['s', 'start', 85, 80, 'Menemukan masalah', { lw: 10 }], ['a1', 'user', 210, 80, 'Memindai QR atau memilih lokasi'], ['a2', 'user', 380, 80, 'Menulis keluhan dan memotret dengan kamera'],
      ['g0', 'gw', 380, 240, 'Lengkap?', { lp: [0, 42, 'middle'] }], ['b1', 'service', 550, 240, 'Menyimpan keluhan, tampil di daftar petugas'], ['b2', 'service', 740, 240, 'Analisis AI: jenis, prioritas, tindakan'],
      ['x1', 'error', 695, 272, 'AI gagal: tampil tanpa label, supervisor bisa menganalisis ulang', { on: 'b2', lp: [-26, 22, 'end'], lw: 20 }],
      ['p1', 'user', 740, 620, 'Masuk dengan akun petugas, membuka tab Keluhan'], ['g1', 'gw', 900, 620, 'Sudah diklaim?', { lp: [34, 4, 'start'] }],
      ['p2', 'user', 1090, 555, 'Menekan Saya kerjakan sekarang'], ['p3', 'user', 1090, 685, 'Menekan Ambil alih'], ['p4', 'task', 1260, 620, 'Membersihkan atau memperbaiki lokasi'], ['p5', 'user', 1430, 620, 'Memotret bukti dengan kamera'],
      ['c1', 'service', 1430, 400, 'AI mendeskripsikan foto bukti'], ['g2', 'gw', 1590, 620, 'Foto sudah baik?', { lp: [34, -24, 'start'] }], ['c2', 'service', 1760, 240, 'Menyimpan bukti, status Selesai, mencatat log'], ['a3', 'user', 1760, 80, 'Melihat status Selesai ditangani'], ['e1', 'end', 1600, 80, 'Selesai'],
    ],
    edges: [['s', 'a1'], ['a1', 'a2'], ['a2', 'g0', { s: 'b', e: 't' }], ['g0', 'a2', { s: 'l', e: 'l', via: 295, label: 'Belum' }], ['g0', 'b1', { label: 'Ya' }], ['b1', 'b2'], ['b2', 'p1', { s: 'b', e: 't' }], ['x1', 'p1', { s: 'b', e: 't', via: 480 }],
      ['p1', 'g1'], ['g1', 'p2', { s: 't', e: 'l', label: 'Belum', at: [908, 548, 'start'] }], ['g1', 'p3', { s: 'b', e: 'l', label: 'Oleh petugas lain', at: [908, 702, 'start'] }], ['p2', 'p4', { s: 'r', e: 't' }], ['p3', 'p4', { s: 'r', e: 'b' }], ['p4', 'p5'],
      ['p5', 'c1', { s: 't', e: 'b' }], ['c1', 'g2', { s: 'r', e: 't' }], ['g2', 'p5', { s: 'b', e: 'b', via: 700, label: 'Foto ulang', at: [1510, 693, 'middle'] }], ['g2', 'c2', { s: 'r', e: 'b', label: 'Kirim' }], ['c2', 'a3', { s: 't', e: 'b' }], ['a3', 'e1', { s: 'l', e: 'r' }]],
  }),
  model({
    id: 'to-be-2-tugas-harian', name: 'To-be 2: tugas harian petugas', w: 1470,
    lanes: [['Petugas', 290], ['Sistem Kato Report', 190]],
    nodes: [
      ['s', 'start', 85, 180, 'Mulai bertugas', { lw: 10 }], ['p1', 'user', 220, 180, 'Masuk, membuka tab Tugas harian'], ['p2', 'user', 390, 180, 'Memilih lokasi'], ['p3', 'user', 560, 180, 'Memotret satu tugas dengan kamera'],
      ['c1', 'service', 560, 385, 'Mencap foto: nama, lokasi, jam, dan GPS'], ['g1', 'gw', 730, 180, 'GPS di kampus?', { lp: [0, 42, 'middle'] }], ['p4', 'user', 730, 75, 'Menekan Tetap kirim'], ['p5', 'user', 910, 180, 'Mengirim foto dan catatan'],
      ['c2', 'service', 910, 385, 'Memeriksa umur dan pemakaian foto'], ['g2', 'gw', 1070, 385, 'Foto sah?', { lp: [0, 42, 'middle'] }], ['c3', 'service', 1230, 385, 'Menyimpan tugas, menandai yang di luar kampus'],
      ['g3', 'gw', 1230, 180, 'Ada tugas lain?', { lp: [-32, 5, 'end'] }], ['e', 'end', 1390, 180, 'Selesai'],
    ],
    edges: [['s', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'c1', { s: 'b', e: 't' }], ['c1', 'g1', { s: 'r', e: 'l', via: 665 }], ['g1', 'p5', { label: 'Ya' }], ['g1', 'p4', { s: 't', e: 'b', label: 'Tidak' }], ['p4', 'p5', { s: 'r', e: 't' }],
      ['p5', 'c2', { s: 'b', e: 't' }], ['c2', 'g2'], ['g2', 'c3', { label: 'Ya' }], ['g2', 'p3', { s: 't', e: 't', via: 20, label: 'Tidak: foto baru', at: [1062, 340, 'end'] }], ['c3', 'g3', { s: 't', e: 'b' }], ['g3', 'p3', { s: 't', e: 't', via: 20, label: 'Ya' }], ['g3', 'e', { label: 'Tidak' }]],
  }),
  model({
    id: 'to-be-3-supervisor', name: 'To-be 3: ringkasan harian dan pekerjaan supervisor', w: 1240,
    lanes: [['Sistem Kato Report', 150], ['Supervisor', 480]],
    nodes: [
      ['t', 'timer', 85, 65, 'Setiap hari 17.00 WIB', { lw: 12 }], ['a1', 'service', 230, 65, 'AI menyusun ringkasan dari keluhan hari itu'], ['e0', 'end', 400, 65, 'Ringkasan tersimpan', { lw: 11 }],
      ['s', 'start', 85, 390, 'Perlu memantau', { lw: 10 }], ['v1', 'user', 230, 390, 'Masuk ke dashboard'], ['g', 'gw', 400, 390, 'Pilih kegiatan', { lp: [-14, -30, 'end'] }],
      ['v2', 'user', 660, 220, 'Membaca ringkasan dan grafik, mengekspor data'], ['v3', 'user', 660, 335, 'Memeriksa rekap kebersihan dan laporan yang ditandai'], ['v4', 'user', 660, 450, 'Memeriksa keluhan selesai dan foto buktinya'], ['v5', 'user', 660, 565, 'Mengelola akun, uraian tugas, dan stiker QR'],
      ['g2', 'gw', 830, 450, 'Penutupan benar?', { lp: [0, -32, 'middle'] }], ['v6', 'user', 1000, 450, 'Membuka kembali keluhan'], ['b1', 'service', 1000, 65, 'Mengembalikan keluhan ke daftar petugas'], ['e2', 'endmsg', 1160, 65, 'Keluhan terbuka (ke to-be 1)', { lw: 14 }], ['e1', 'end', 830, 220, 'Selesai', { lp: [26, 4, 'start'] }], ['e3', 'end', 830, 335, 'Selesai', { lp: [26, 4, 'start'] }], ['e4', 'end', 830, 565, 'Selesai', { lp: [26, 4, 'start'] }],
    ],
    edges: [['t', 'a1'], ['a1', 'e0'], ['s', 'v1'], ['v1', 'g'], ['g', 'v2', { s: 't', e: 'l', label: 'Memantau', at: [410, 213, 'start'] }], ['g', 'v3', { s: 'r', e: 'l', via: 510 }], ['g', 'v4', { s: 'r', e: 'l', via: 510, label: 'Memeriksa' }], ['g', 'v5', { s: 'b', e: 'l', label: 'Mengelola', at: [410, 558, 'start'] }],
      ['v2', 'e1'], ['v3', 'e3'], ['v4', 'g2'], ['g2', 'v6', { label: 'Tidak' }], ['g2', 'e4', { s: 'b', e: 't', label: 'Ya' }], ['v5', 'e4'], ['v6', 'b1', { s: 't', e: 'b' }], ['b1', 'e2']],
  }),
];

for (const m of models) {
  for (const [from, to] of m.flows.map((f) => [f.from, f.to])) {
    if (!m.nodes.some((n) => n.id === from) || !m.nodes.some((n) => n.id === to)) throw new Error(`${m.id}: ${from} -> ${to}`);
  }
  writeFileSync(new URL(`../../bpmn/${m.id}.svg`, import.meta.url), `${bpmnSvg(m)}\n`);
  writeFileSync(new URL(`../../bpmn/${m.id}.bpmn`, import.meta.url), bpmnXml(m));
  console.log(`docs/bpmn/${m.id}.svg, .bpmn`);
}
