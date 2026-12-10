/**
 * Plays the whole Kato story against the demo stack and records each part:
 *
 *   reporter    a student scans the QR at Lapang Voli and reports an overflowing bin
 *   staff       Dimas signs in, takes the complaint, closes it with a proof photo
 *   tasks       Dimas sends one daily task with a photo
 *   done        the student's status page shows it finished
 *   supervisor  the dashboard: AI summary, charts, the complaint, staff reports, log, Kato Bot
 *
 *   node demo-video/capture/record.mjs                 every part, in order
 *   node demo-video/capture/record.mjs staff tasks     only these parts
 *
 * Needs stack.mjs and seed.mjs first. Writes raw/<part>.mp4 and raw/<part>.json,
 * then copies them to demo-video/public/capture/ for the composition.
 */
import { chromium, devices } from '@playwright/test';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BASE_URL } from './config.mjs';
import { glide, pan, pointerScript, RAW, Recorder, reveal, tap, type } from './recorder.mjs';

const PUBLIC = 'demo-video/public/capture';
const STATE = `${RAW}/state.json`;
const ON_CAMPUS = { latitude: -7.3349, longitude: 108.2219, accuracy: 8 };
const ADMIN = { username: 'admin', password: 'Admin123!' };
const STAFF = { username: 'dimas@contoh.id', password: '123456' };
const COMPLAINT =
  'Tempat sampah di pinggir lapangan penuh sampai meluber, sampah plastiknya berserakan dan mulai bau.';

const state = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : {};
const save = () => writeFileSync(STATE, JSON.stringify(state, null, 2));

/** One browser per camera feed: Chrome takes the fake camera file at launch. */
const launch = (feed) =>
  chromium.launch({
    channel: 'chrome',
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      ...(feed ? [`--use-file-for-fake-video-capture=${RAW}/${feed}.y4m`] : []),
      '--hide-scrollbars',
      '--font-render-hinting=none',
    ],
  });

async function phone(browser) {
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    deviceScaleFactor: 2,
    baseURL: BASE_URL,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    permissions: ['geolocation', 'camera'],
    geolocation: ON_CAMPUS,
  });
  await context.addInitScript(pointerScript, 'touch');
  return context;
}

async function desktop(browser) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
    baseURL: BASE_URL,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
  });
  await context.addInitScript(pointerScript, 'arrow');
  return context;
}

const settle = (page, ms = 1200) =>
  page.waitForLoadState('networkidle').then(() => page.evaluate(() => scrollTo(0, 0))).then(() => page.waitForTimeout(ms));

async function shoot(page, rec, label) {
  const camera = page.getByRole('dialog', { name: 'Kamera' });
  const shutter = camera.getByRole('button', { name: 'Ambil foto' });
  await shutter.waitFor();
  await page.waitForFunction(() => {
    const v = document.querySelector('video');
    return v && v.readyState >= 2 && v.videoWidth > 0;
  });
  await rec.mark(`${label}-camera`);
  await page.waitForTimeout(1600);
  await tap(shutter, { pause: 180 });
  await rec.mark(`${label}-shutter`);
  await camera.waitFor({ state: 'hidden' });
}

const PARTS = {
  async reporter() {
    const browser = await launch('kamera-keluhan');
    const page = await (await phone(browser)).newPage();
    await page.goto('/report/LAPANG-VOLI');
    await settle(page);
    const rec = new Recorder(page, 'reporter');
    await rec.start();
    await page.waitForTimeout(1500);
    await rec.mark('open');

    const field = page.getByLabel('Apa yang bermasalah?');
    await reveal(field);
    await rec.mark('describe');
    await type(field, COMPLAINT, 34);
    await page.waitForTimeout(700);

    await tap(page.getByRole('button', { name: 'Buka kamera' }));
    await shoot(page, rec, 'photo');
    await page.waitForTimeout(1300);
    await rec.mark('photo-taken');

    await tap(page.getByRole('button', { name: 'Kirim laporan' }));
    await rec.mark('submit');
    await page.waitForURL(/\/reports\/[^/]+$/);
    state.reportId = page.url().split('/').pop();
    save();
    await page.getByText('Laporan kamu sudah masuk').waitFor();
    await rec.mark('received');
    await page.waitForTimeout(900);
    const analysing = page.getByText('Sedang menganalisis keluhan kamu…');
    if (await analysing.isVisible()) {
      await reveal(analysing);
      await rec.mark('analysing');
    }
    const result = page.getByText('Hasil analisis').locator('xpath=ancestor::*[contains(@class,"card")][1]');
    await result.getByText(/Prioritas (tinggi|sedang|rendah)/).waitFor({ timeout: 20_000 });
    await page.waitForTimeout(500);
    await reveal(result);
    await rec.mark('analysis', result);
    // The analysis as stored, for the composition's ticket scene.
    writeFileSync(`${RAW}/report.json`, JSON.stringify(await (await page.request.get(`/api/reports/${state.reportId}`)).json(), null, 2));
    await page.waitForTimeout(4200);
    await pan(page, 420, 1500);
    await rec.mark('tracker');
    await page.waitForTimeout(2200);
    await rec.stop();
    await browser.close();
  },

  async staff() {
    const browser = await launch('kamera-bukti');
    const page = await (await phone(browser)).newPage();
    await page.goto('/login?next=/staff/LAPANG-VOLI');
    await settle(page);
    const rec = new Recorder(page, 'staff');
    await rec.start();
    await page.waitForTimeout(1000);
    await rec.mark('login');
    await type(page.locator('#u'), STAFF.username, 55);
    await type(page.locator('#p'), STAFF.password, 90);
    await tap(page.getByRole('button', { name: 'Masuk', exact: true }));
    if (!/\/staff/.test(page.url())) await page.waitForURL(/\/(staff|clean)/, { timeout: 8000 }).catch(() => page.goto('/staff/LAPANG-VOLI'));
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(900);
    await rec.mark('staff-home', page.getByText('Masuk sebagai petugas').locator('xpath=ancestor::*[contains(@class,"card") or contains(@class,"glass")][1]'));
    await page.waitForTimeout(1800);

    const card = page.locator('article').filter({ hasText: 'Tempat sampah di pinggir lapangan' }).first();
    await reveal(card);
    await page.waitForTimeout(1600);
    await rec.mark('card', card);
    await page.waitForTimeout(1500);
    await tap(card.getByRole('button', { name: 'Saya kerjakan sekarang' }));
    await card.getByText('Kamu yang mengerjakan ini').waitFor();
    await rec.mark('claimed', card);
    await page.waitForTimeout(2200);

    await tap(card.getByRole('button', { name: /Sudah selesai/ }));
    await shoot(page, rec, 'proof');
    await card.getByText('AI sedang membaca foto…').waitFor({ timeout: 5000 }).catch(() => {});
    await rec.mark('proof-reading', card);
    const send = card.getByRole('button', { name: 'Kirim', exact: true });
    await page.waitForFunction(() => !document.body.innerText.includes('AI sedang membaca foto'), null, { timeout: 20_000 });
    await reveal(send);
    await rec.mark('proof-described', card);
    await page.waitForTimeout(3600);
    await tap(send);
    await page.getByText('Laporan selesai. Terima kasih!').waitFor();
    await rec.mark('resolved');
    await page.waitForTimeout(2600);
    await rec.stop();
    await page.context().storageState({ path: `${RAW}/staff-session.json` });
    await browser.close();
  },

  async tasks() {
    const browser = await launch('kamera-bukti');
    const context = await phone(browser);
    await context.addCookies(JSON.parse(readFileSync(`${RAW}/staff-session.json`, 'utf8')).cookies);
    const page = await context.newPage();
    await page.goto('/staff/LAPANG-VOLI');
    await settle(page);
    const rec = new Recorder(page, 'tasks');
    await rec.start();
    await page.waitForTimeout(800);
    await tap(page.getByRole('button', { name: /^Tugas harian/ }));
    await page.waitForTimeout(900);
    await rec.mark('tab');
    const task = page.getByRole('button', { name: /Membuang sampah/ }).first();
    await reveal(task);
    await page.waitForTimeout(900);
    await tap(task);
    await page.waitForTimeout(800);
    const tile = page.getByRole('button', { name: 'Foto', exact: true }).first();
    await reveal(tile);
    await rec.mark('task-open', tile.locator('xpath=ancestor::*[contains(@class,"card") or self::article][1]'));
    await tap(tile);
    await shoot(page, rec, 'task');
    await page.waitForTimeout(1500);
    await type(page.locator('textarea[id^="desc-"]').first(), 'Sampah sudah dibuang ke TPS, kantong diganti baru.', 32);
    await page.waitForTimeout(600);
    const send = page.getByRole('button', { name: 'Kirim', exact: true }).first();
    await rec.mark('task-ready', send.locator('xpath=ancestor::*[contains(@class,"card") or self::article][1]'));
    await tap(send);
    await page.getByText(/Terkirim/).first().waitFor({ timeout: 15_000 });
    await rec.mark('task-sent');
    await page.waitForTimeout(2600);
    await rec.stop();
    await browser.close();
  },

  async done() {
    const browser = await launch();
    const page = await (await phone(browser)).newPage();
    await page.goto(`/reports/${state.reportId}`);
    await settle(page);
    const tracker = page.getByText('Status penanganan').locator('xpath=ancestor::*[contains(@class,"card")][1]');
    await reveal(tracker);
    await page.waitForTimeout(600);
    const rec = new Recorder(page, 'done');
    await rec.start();
    await page.waitForTimeout(800);
    await rec.mark('tracker', tracker);
    await page.waitForTimeout(3500);
    await rec.stop();
    await browser.close();
  },

  async supervisor() {
    const browser = await launch();
    const context = await desktop(browser);
    const login = await context.request.post('/api/auth/login', { data: ADMIN });
    if (!login.ok()) throw new Error('supervisor login failed');
    const page = await context.newPage();
    await page.goto('/supervisor');
    await settle(page, 2500);
    const rec = new Recorder(page, 'supervisor');
    await rec.start();
    await page.waitForTimeout(1500);
    await rec.mark('overview');
    const section = (name) => page.getByRole('tab', { name, exact: true }).or(page.getByRole('button', { name, exact: true })).first();
    const park = () => glide(page, 1395, 470, 420);

    // The AI summary of today, generated on screen.
    await tap(page.getByRole('button', { name: 'Buat ulang' }));
    const summary = page.getByText('Ringkasan hari ini').locator('xpath=ancestor::*[contains(@class,"glass") or contains(@class,"card")][1]');
    await page.waitForTimeout(1800);
    const more = summary.getByText('Selengkapnya');
    if (await more.isVisible()) await tap(more);
    await page.waitForTimeout(700);
    await park();
    await rec.mark('summary', summary);
    await page.waitForTimeout(6500);
    await pan(page, 420, 1500);
    await rec.mark('kpi');
    await page.waitForTimeout(4000);

    // Charts: they draw themselves as they come into view, so the page is walked down slowly.
    for (const [name, mark] of [['Keluhan', 'charts-complaints'], ['Laporan Petugas', 'charts-staff']]) {
      await pan(page, -99999, 900);
      await tap(section(name));
      await page.waitForTimeout(1200);
      await park();
      await rec.mark(mark);
      for (let i = 0; i < 4; i++) {
        await pan(page, 560, 1700);
        await page.waitForTimeout(2600);
      }
    }
    await pan(page, -99999, 1200);
    await page.waitForTimeout(500);

    // Today's complaints, with who closed the Lapang Voli one and its proof photo.
    await tap(section(/^Laporan\s*\d*$/));
    await settle(page, 400);
    await tap(page.getByRole('button', { name: 'Keluhan', exact: true }));
    await page.waitForTimeout(900);
    await tap(page.getByRole('button', { name: 'Hari ini', exact: true }));
    await page.waitForTimeout(1200);
    await rec.mark('complaints-today');
    const row = page.locator('article').filter({ hasText: 'Lapang Voli' }).first();
    await reveal(row);
    await park();
    await page.waitForTimeout(600);
    await rec.mark('complaint', row);
    await page.waitForTimeout(2500);
    const proof = row.getByText('Bukti penyelesaian');
    if (await proof.isVisible()) {
      const box = await proof.boundingBox();
      await glide(page, box.x + 40, box.y - 60, 700);
    }
    await page.waitForTimeout(3500);
    await pan(page, -99999, 900);

    // The staff's daily reports. Its name carries the count of flagged reports, e.g. "Kebersihan 3".
    await tap(page.getByRole('button', { name: /^Kebersihan/ }).first());
    await page.waitForTimeout(1500);
    await park();
    await rec.mark('cleaning');
    await page.waitForTimeout(3000);
    await pan(page, 520, 1700);
    await rec.mark('cleaning-table');
    await page.waitForTimeout(3800);
    await pan(page, -99999, 1000);

    // Everything anyone did, in one log.
    await tap(section('Pengelolaan'));
    await page.waitForTimeout(600);
    await tap(page.getByRole('button', { name: 'Log aktivitas' }));
    await page.waitForTimeout(800);
    await tap(page.getByRole('button', { name: 'Hari ini', exact: true }));
    await page.waitForTimeout(1000);
    await park();
    await rec.mark('activity');
    await pan(page, 460, 1600);
    await page.waitForTimeout(4200);
    await pan(page, -99999, 1000);

    // Kato Bot answers a question from the data.
    await tap(page.getByRole('button', { name: /Kato Bot|Tanya Kato|Buka/ }).last());
    await page.waitForTimeout(900);
    const chat = page.getByRole('dialog', { name: 'Kato Bot' });
    await rec.mark('bot-open', chat);
    await page.waitForTimeout(1200);
    await tap(chat.getByRole('button', { name: /Gedung mana/ }).first());
    await rec.mark('bot-asked', chat);
    await chat.getByText('Jawaban Kato Bot').waitFor({ timeout: 20_000 });
    await page.waitForTimeout(500);
    await rec.mark('bot-answer', chat);
    await page.waitForTimeout(6000);
    await rec.stop();
    await browser.close();
  },
};

const wanted = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PARTS);
mkdirSync(PUBLIC, { recursive: true });
for (const part of wanted) {
  console.log(`▶ ${part}`);
  await PARTS[part]();
  for (const ext of ['mp4', 'json']) copyFileSync(`${RAW}/${part}.${ext}`, `${PUBLIC}/${part}.${ext}`);
  if (part === 'reporter') copyFileSync(`${RAW}/report.json`, `${PUBLIC}/report.json`);
}
