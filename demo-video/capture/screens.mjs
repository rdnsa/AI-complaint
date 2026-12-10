/**
 * The phone screenshots in the user guide (docs/panduan-umum.html), from the same
 * made-up data as the video. Writes docs/layar/*.png.
 *
 *   demo-video/capture/run.sh screens
 */
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { BASE_URL, STAFF } from './config.mjs';

const OUT = 'docs/layar';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });

async function phone(login) {
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    deviceScaleFactor: 2,
    baseURL: BASE_URL,
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    permissions: ['geolocation'],
    geolocation: { latitude: -7.3349, longitude: 108.2219, accuracy: 8 },
  });
  if (login && !(await context.request.post('/api/auth/login', { data: login })).ok()) throw new Error(`login ${login.username}`);
  return context.newPage();
}

async function shot(page, name, target, room = 90) {
  await page.waitForLoadState('networkidle');
  // A little room above the target, so its heading is not cut off.
  if (target) await target.evaluate((el, room) => scrollTo(0, el.getBoundingClientRect().top + scrollY - room), room);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  console.log(`${OUT}/${name}.png`);
}

const reporter = await phone();
await reporter.goto('/report/C-2');
await reporter.getByLabel('Apa yang bermasalah?').fill('Tisu toilet di lantai 2 habis di semua bilik.');
await shot(reporter, 'formulir-keluhan', reporter.getByLabel('Apa yang bermasalah?'));
const { data } = await (await reporter.request.get('/api/reports/public?status=resolved')).json();
// The first one is today's, sent through the app with real photos; the month before it is bulk data.
const [done] = data;
await reporter.goto(`/reports/${done.id}`);
await shot(reporter, 'status-laporan');
await reporter.goto('/reports');
await shot(reporter, 'papan-laporan');

const staff = await phone({ username: STAFF[0].username, password: '123456' });
await staff.goto('/staff');
await shot(staff, 'keluhan-petugas', staff.locator('article').first());
await staff.getByRole('button', { name: /^Tugas harian/ }).click();
await shot(staff, 'tugas-harian', staff.getByRole('button', { name: /^Tugas harian/ }));

const supervisor = await phone({ username: 'admin', password: 'Admin123!' });
await supervisor.goto('/supervisor');
await shot(supervisor, 'ringkasan-supervisor');
await supervisor.getByRole('button', { name: /^Laporan\s*\d*$/ }).or(supervisor.getByRole('tab', { name: /^Laporan\s*\d*$/ })).first().click();
await supervisor.getByRole('button', { name: 'Keluhan', exact: true }).click();
await shot(supervisor, 'daftar-keluhan-supervisor', supervisor.locator('article').first(), 130);
await supervisor.getByRole('button', { name: /Kato Bot|Tanya Kato|Buka/ }).last().click();
const chat = supervisor.getByRole('dialog', { name: 'Kato Bot' });
await chat.getByRole('button', { name: /Gedung mana/ }).first().click();
await chat.getByText('Jawaban Kato Bot').waitFor({ timeout: 20_000 });
await shot(supervisor, 'kato-bot');
await browser.close();
