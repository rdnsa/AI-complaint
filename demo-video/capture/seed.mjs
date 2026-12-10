/**
 * Fills the demo database with the last 30 days of made-up complaints and
 * cleaning reports (scripts/seed-mock.mjs), so the dashboard has a month to draw,
 * then today's complaints from other reporters through the API, with photos.
 *
 *   node demo-video/capture/seed.mjs       (from the repository root, after stack.mjs is up)
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { BASE_URL, STATE_DIR } from './config.mjs';

// shortcut: runs a patched copy of seed-mock.mjs pointed at the demo database; a flag on the original would be cleaner if this is kept.
const source = readFileSync('scripts/seed-mock.mjs', 'utf8');
const patched = source.replace("'kato', where, ...args", `'kato', where, '--persist-to', '${STATE_DIR}', ...args`);
if (patched === source) throw new Error('seed-mock.mjs changed: the --persist-to patch no longer applies');
const copy = `${STATE_DIR}/seed-mock.mjs`;
writeFileSync(copy, patched);
execFileSync('node', [copy], { stdio: 'inherit' });

// --- today: a few complaints from other reporters, so today's board and summary are not empty ---
async function session(username, password) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error(`login ${username}: ${res.status}`);
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

async function call(path, { cookie, body, method = 'POST' } = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: { ...(cookie && { cookie }), ...(body && { 'content-type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.json();
}

async function upload(file, kind, cookie) {
  const form = new FormData();
  form.append('file', new Blob([readFileSync(`demo-video/capture/photos/${file}`)], { type: 'image/jpeg' }), 'foto.jpg');
  const res = await fetch(`${BASE_URL}/api/uploads?kind=${kind}`, { method: 'POST', body: form, headers: cookie ? { cookie } : {} });
  if (!res.ok) throw new Error(`upload ${file}: ${res.status}`);
  return (await res.json()).key;
}

const TODAY = [
  { area: 'ADM-1', photo: 'toilet-2.jpg', text: 'Lantai toilet basah dan licin, ada genangan air di dekat wastafel.', claim: 'wulan@contoh.id' },
  { area: 'C-2', photo: 'toilet-1.jpg', text: 'Tisu toilet di lantai 2 habis di semua bilik.', resolve: 'bayu@contoh.id' },
  { area: 'H-1', photo: 'toilet-3.jpg', text: 'Sabun cuci tangan di toilet habis sejak pagi.' },
  { area: 'C-4', photo: 'toilet-1.jpg', text: 'Toilet pria lantai 4 bau pesing menyengat.' },
];
for (const c of TODAY) {
  const photo_key = await upload(c.photo, 'report');
  const { id } = await call('/api/reports', { body: { area_id: c.area, description: c.text, photo_key } });
  const who = c.claim ?? c.resolve;
  if (who) {
    const cookie = await session(who, '123456');
    await call(`/api/reports/${id}`, { cookie, method: 'PATCH', body: { status: 'in_progress' } });
    if (c.resolve) {
      const proof = await upload(c.photo, 'proof', cookie);
      await call(`/api/reports/${id}`, { cookie, method: 'PATCH', body: { status: 'resolved', proof_photo_key: proof } });
    }
  }
  console.log(`today: ${c.area} ${c.text}`);
}
