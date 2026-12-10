/** Shared by the demo capture scripts. */
export const STATE_DIR = 'demo-video/capture/.state';
export const PORT = 8790;
export const MOCK_PORT = 8797;
export const BASE_URL = `http://127.0.0.1:${PORT}`;

/**
 * Made-up staff for everything that is recorded or published: the seeds carry the
 * real placement list, and those people never did what the demo shows.
 */
const NAMES = ['Dimas Prasetya', 'Wulan', 'Bayu', 'Ratna', 'Hendra', 'Yanti', 'Surya Permana', 'Tono', 'Nining', 'Galih', 'Eko Saputra'];
export const STAFF = NAMES.map((name) => ({ name, username: `${name.split(' ')[0].toLowerCase()}@contoh.id` }));
