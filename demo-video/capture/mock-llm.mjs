/**
 * A stand-in for Gemini while recording the demo, speaking the OpenAI
 * chat-completions format like e2e/support/mock-llm.mjs, but answering the way
 * the real model would: Indonesian summaries tied to the complaint, a daily
 * summary counted from the day's real rows, and Kato Bot answers built from
 * what the Worker's tools actually returned.
 */
import { createServer } from 'node:http';

const json = (value) => ({
  id: 'demo',
  object: 'chat.completion',
  choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: JSON.stringify(value) } }],
  usage: { prompt_tokens: 420, completion_tokens: 90 },
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// First match wins; the last rule catches everything.
const RULES = [
  {
    test: /sampah/i,
    categories: ['cleanliness', 'odor'],
    priority: 'medium',
    summary: 'Tempat sampah di pinggir lapangan penuh dan meluber; sampah plastik berserakan dan mulai berbau.',
    recommendation: 'Kosongkan tempat sampah, sapu sampah yang berserakan, lalu cuci wadahnya dan pasang kantong baru.',
  },
  {
    test: /basah|licin|genang/i,
    categories: ['flooding', 'cleanliness'],
    priority: 'high',
    summary: 'Lantai toilet basah dan licin karena genangan air di dekat wastafel.',
    recommendation: 'Pasang tanda lantai licin, keringkan lantai segera, lalu periksa kebocoran di wastafel.',
  },
  {
    test: /tisu/i,
    categories: ['supplies'],
    priority: 'low',
    summary: 'Tisu toilet habis di semua bilik.',
    recommendation: 'Isi ulang tisu di setiap bilik toilet.',
  },
  {
    test: /sabun/i,
    categories: ['supplies'],
    priority: 'low',
    summary: 'Sabun cuci tangan di toilet habis.',
    recommendation: 'Isi ulang sabun di semua wastafel.',
  },
  {
    test: /bau|pesing/i,
    categories: ['odor'],
    priority: 'medium',
    summary: 'Toilet berbau pesing menyengat.',
    recommendation: 'Siram dan sikat urinoir serta lantai, lalu beri pewangi ruangan.',
  },
  {
    test: /selokan|saluran|mampet|tersumbat|meluap|banjir/i,
    categories: ['flooding', 'cleanliness'],
    priority: 'high',
    summary: 'Saluran air tersumbat sehingga air meluap.',
    recommendation: 'Bersihkan sumbatan saluran dan keringkan area yang tergenang.',
  },
  { test: /./, categories: ['cleanliness'], priority: 'low', summary: null, recommendation: 'Bersihkan area pada jadwal pembersihan berikutnya.' },
];

function analysis(text) {
  const complaint = text.split('Keluhan:')[1]?.trim() ?? text;
  const rule = RULES.find((r) => r.test.test(complaint));
  return json({
    categories: rule.categories,
    priority: rule.priority,
    summary: rule.summary ?? complaint.split(/[.!?]/)[0].slice(0, 100),
    recommendation: rule.recommendation,
  });
}

function proofDescription(text) {
  if (/sampah/i.test(text)) {
    return 'Tempat sampah kayu di tepi jalur paving sudah kosong dan terpasang kantong plastik hitam baru; tidak tampak sampah berserakan di sekitarnya.';
  }
  return 'Area pada foto terlihat bersih dan kering, tidak tampak sampah atau genangan air.';
}

/** The day's complaints and work, read back from the lines summarizeDay() wrote. */
function dailySummary(text) {
  // The location may hold " - " itself ("Gedung X - Lantai 2"): the summary starts after the last one.
  const items = [...text.matchAll(/^\d+\. \[(\w+)\] (.+) - (.+)$/gm)].map((m) => ({ priority: m[1], location: m[2], summary: m[3] }));
  const byLocation = new Map();
  for (const i of items) {
    const building = i.location.split(' - ')[0];
    byLocation.set(building, (byLocation.get(building) ?? 0) + 1);
  }
  const [top, topCount] = [...byLocation].sort((a, b) => b[1] - a[1])[0] ?? ['-', 0];
  const high = items.filter((i) => i.priority === 'high');
  const num = (re) => Number(text.match(re)?.[1] ?? 0);
  const reports = num(/Jumlah laporan kerja: (\d+)/);
  const staff = num(/dari (\d+) petugas/);
  const covered = num(/Area yang dilaporkan: (\d+)/);
  const total = num(/Area yang dilaporkan: \d+ dari (\d+)/);
  const busiest = text.match(/Petugas paling aktif: ([^(\n]+)/)?.[1]?.trim();

  const summary = [
    `Hari ini masuk ${items.length} keluhan; ${top} paling sering dilaporkan (${topCount} keluhan) dan ${high.length} keluhan berprioritas tinggi.`,
    high.length ? `Yang paling mendesak: ${high[0].summary.charAt(0).toLowerCase()}${high[0].summary.slice(1).replace(/\.$/, '')} (${high[0].location}).` : '',
    reports
      ? `Petugas kebersihan mengirim ${reports} laporan kerja dari ${staff} petugas, mencakup ${covered} dari ${total} area${busiest ? `, dengan ${busiest} sebagai petugas paling aktif` : ''}.`
      : 'Belum ada laporan kerja petugas kebersihan hari ini.',
  ].filter(Boolean).join(' ');

  const highlights = [
    high[0] && `Keringkan lantai licin di ${high[0].location.replace(' - ', ', ')}`,
    `Periksa ulang kebersihan ${top}`,
    total > covered && `${total - covered} area belum dilaporkan dikerjakan hari ini`,
    'Pastikan bukti foto diunggah setiap selesai',
  ].filter(Boolean);
  return json({ summary, highlights });
}

const LABELS = { building: 'Gedung', category: 'Kategori', priority: 'Prioritas' };

function ask(body) {
  const results = body.messages.filter((m) => m.role === 'tool');
  const question = [...body.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
  if (!results.length) {
    const since = new Date(Date.now() - 29 * 86400_000 + 7 * 3600_000).toISOString().slice(0, 10);
    const group_by = /petugas/i.test(question) ? 'staff' : /kategori|masalah/i.test(question) ? 'category' : 'building';
    return {
      id: 'demo',
      object: 'chat.completion',
      choices: [{
        index: 0,
        finish_reason: 'tool_calls',
        message: {
          role: 'assistant',
          content: null,
          tool_calls: [{ id: 'call_1', type: 'function', function: { name: 'count_reports', arguments: JSON.stringify({ group_by, since }) } }],
        },
      }],
      usage: { prompt_tokens: 900, completion_tokens: 30 },
    };
  }
  const data = JSON.parse(results[0].content);
  const rows = (Array.isArray(data) ? data : data.rows ?? data.groups ?? []).filter((r) => r && typeof r.count === 'number');
  rows.sort((a, b) => b.count - a.count);
  const name = (r) => String(r.label ?? r.name ?? r.key ?? r.group ?? '-').replace(/^([A-J]) - (.+)$/, 'Gedung $2 ($1)');
  let content;
  if (!rows.length) {
    content = `Data 30 hari terakhir: ${JSON.stringify(data).slice(0, 200)}`;
  } else {
    const [first, ...rest] = rows;
    const done = first.resolved != null ? `, ${first.resolved} di antaranya sudah selesai` : '';
    const high = first.high ? ` dan ${first.high} berprioritas tinggi` : '';
    content =
      `Dalam 30 hari terakhir, ${name(first)} paling banyak dikeluhkan: ${first.count} laporan${done}${high}.` +
      (rest.length ? ` Berikutnya ${rest.slice(0, 2).map((r) => `${name(r)} (${r.count})`).join(' dan ')}.` : '');
  }
  return {
    id: 'demo',
    object: 'chat.completion',
    choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content } }],
    usage: { prompt_tokens: 1200, completion_tokens: 60 },
  };
}

async function answer(body) {
  const first = String(body.messages[0].content);
  const last = body.messages[body.messages.length - 1];
  const lastText = Array.isArray(last.content) ? last.content.map((p) => p.text ?? '').join('') : String(last.content ?? '');
  if (body.tools) {
    await sleep(900);
    return ask(body);
  }
  if (first.startsWith('Kamu membantu supervisor')) {
    await sleep(1400);
    return json({ description: proofDescription(lastText) });
  }
  if (first.includes('laporan harian')) return dailySummary(lastText);
  // Long enough for the "AI sedang menganalisis" state to be seen on screen.
  await sleep(3200);
  return analysis(lastText);
}

export function startMockLlm(port) {
  const server = createServer(async (req, res) => {
    const send = (status, value) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(value));
    };
    if (req.method !== 'POST' || !req.url.endsWith('/chat/completions')) return send(404, { error: { message: 'unknown' } });
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      send(200, await answer(JSON.parse(Buffer.concat(chunks).toString())));
    } catch (error) {
      console.error('[mock-llm]', error);
      send(500, { error: { message: String(error) } });
    }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}
