/**
 * The app the demo is recorded from: the real Worker and frontend, on a fresh
 * database of its own (demo-video/capture/.state, never .wrangler/state), with
 * the demo mock LLM in place of Gemini. Same steps as e2e/support/start-stack.mjs.
 *
 *   node demo-video/capture/stack.mjs      (from the repository root; keep it running)
 */
import { spawn, spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { MOCK_PORT, PORT, STAFF, STATE_DIR } from './config.mjs';
import { startMockLlm } from './mock-llm.mjs';

const wrangler = 'npx';
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: 'true' };

function prepare(...args) {
  const done = spawnSync(wrangler, ['wrangler', ...args, '--local', '--persist-to', STATE_DIR], { env, encoding: 'utf8' });
  if (done.status !== 0) {
    console.error(done.stdout, done.stderr);
    process.exit(1);
  }
}

rmSync(STATE_DIR, { recursive: true, force: true });
prepare('d1', 'migrations', 'apply', 'kato');
for (const file of ['toilets', 'cleaning-areas', 'staff-duties']) prepare('d1', 'execute', 'kato', `--file=./seed/${file}.sql`);
const nth = (pick) => `CASE n ${STAFF.map((s, i) => `WHEN ${i + 1} THEN '${pick(s)}'`).join(' ')} END`;
prepare(
  'd1', 'execute', 'kato',
  `--command=UPDATE users SET name = ${nth((s) => s.name)}, username = ${nth((s) => s.username)}
     FROM (SELECT id AS sid, row_number() OVER (ORDER BY name) AS n FROM users WHERE role = 'staff') WHERE id = sid;`,
);
console.log('[demo] database siap');

await startMockLlm(MOCK_PORT);
const mockUrl = `http://127.0.0.1:${MOCK_PORT}`;
const vars = {
  LLM_BASE_URL: mockUrl,
  VISION_BASE_URL: mockUrl,
  LLM_MODEL: 'gemini-3.5-flash-lite',
  VISION_MODEL: 'gemini-3.6-flash',
  VISION_API_KEY: 'demo-key',
  LLM_API_KEY: 'demo-key',
  AUTH_SECRET: 'demo-auth-secret-not-used-anywhere-else',
};

const worker = spawn(
  wrangler,
  [
    'wrangler', 'dev',
    '--ip', '127.0.0.1',
    '--port', String(PORT),
    '--inspector-port', String(PORT + 1000),
    '--persist-to', STATE_DIR,
    '--show-interactive-dev-session=false',
    '--log-level', 'warn',
    ...Object.entries(vars).flatMap(([key, value]) => ['--var', `${key}:${value}`]),
  ],
  { env, stdio: 'inherit' },
);
console.log(`[demo] app di http://127.0.0.1:${PORT}`);

const stop = () => {
  worker.kill();
  process.exit(0);
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
worker.on('exit', (code) => process.exit(code ?? 1));
