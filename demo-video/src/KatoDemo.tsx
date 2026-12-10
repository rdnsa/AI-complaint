import { Audio } from '@remotion/media';
import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { AbsoluteFill, interpolate, staticFile, Track, useCurrentFrame } from 'remotion';
import { boxOf, CLIPS, type Segment, timeline, type Timeline } from './clips';
import { type Focus, focusAt } from './parts/Cues';
import { Backdrop } from './parts/Backdrop';
import { Steps } from './parts/Steps';
import { AiTicket } from './scenes/AiTicket';
import { BrowserScene } from './scenes/BrowserScene';
import { PhoneScene } from './scenes/PhoneScene';
import { Intro, Outro } from './scenes/Titles';
import { easeInOut } from './theme';

export const FPS = 30;
/** The track is mastered loud (-11 LUFS); this puts the bed near -18 LUFS under the sounds. */
const MUSIC = 0.42;
const T = 18; // every scene change is an 18-frame dissolve
const fadeTiming = linearTiming({ durationInFrames: T });

// The stretches of each recording that stay in, and how fast they play.
const SEG: Record<'reporter' | 'staff' | 'tasks' | 'done' | 'supervisor', Segment[]> = {
  reporter: [
    { from: 0.2, to: 'describe+0.6' },
    { from: 'describe+0.6', to: 'photo-camera-0.8', rate: 1.6 },
    { from: 'photo-camera-0.8', to: 'analysing+0.2' },
    { from: 'analysing+0.2', to: 'analysis-0.2', rate: 1.4 },
    { from: 'analysis-0.2', to: 'end' },
  ],
  staff: [
    { from: 0.3, to: 'staff-home', rate: 1.3 },
    { from: 'staff-home', to: 'end' },
  ],
  tasks: [{ from: 0.3, to: 'end' }],
  done: [{ from: 0.1, to: 'end', rate: 0.6 }], // a still page: slowed only to give the caption time
  supervisor: [
    { from: 'overview-0.4', to: 'summary-0.3', rate: 1.4 }, // "Buat ulang" while the summary is rewritten
    { from: 'summary-0.3', to: 'kpi+3' },
    { from: 'charts-complaints-0.4', to: 'charts-staff-2.8', rate: 1.8 },
    { from: 'charts-staff-0.4', to: 'complaints-today-6.5', rate: 1.8 },
    { from: 'complaints-today-6.5', to: 'complaint-0.2', rate: 1.3 },
    { from: 'complaint-0.2', to: 'cleaning-2.7' },
    { from: 'cleaning-2.7', to: 'activity-7.5', rate: 1.5 },
    { from: 'activity-5.3', to: 'bot-open-1.2', rate: 1.4 },
    { from: 'bot-open-1.2', to: 'end' },
  ],
};

/** The pushes-in on the phone recordings; the step pill fades while one is on. */
const FOCUS: Record<'reporter' | 'staff' | 'tasks' | 'done', Focus[]> = {
  reporter: [{ from: 'analysis', to: 'tracker-0.3', box: boxOf(CLIPS.reporter, 'analysis'), scale: 1.42 }],
  staff: [
    { from: 'card', to: 'claimed+1.6', box: boxOf(CLIPS.staff, 'card'), scale: 1.22 },
    // The marked box is the whole card, taller than the screen; this is the AI description under the proof photo.
    { from: 'proof-described', to: 'resolved-0.2', box: { x: 16, y: 470, width: 380, height: 290 }, scale: 1.3 },
  ],
  tasks: [{ from: 'task-ready', to: 'end', box: boxOf(CLIPS.tasks, 'task-ready'), scale: 1.22 }],
  done: [{ from: 0.1, to: 'end', box: boxOf(CLIPS.done, 'tracker'), scale: 1.32 }],
};

const TL = Object.fromEntries(
  (Object.keys(SEG) as Array<keyof typeof SEG>).map((k) => [k, timeline(CLIPS[k], SEG[k], FPS)]),
) as Record<keyof typeof SEG, Timeline>;
const len = (name: keyof typeof SEG) => TL[name].frames;

const D = {
  intro: 150,
  reporter: len('reporter'),
  ticket: 330,
  staff: len('staff'),
  tasks: len('tasks'),
  done: len('done'),
  supervisor: len('supervisor'),
  outro: 260,
};
const ORDER = ['intro', 'reporter', 'ticket', 'staff', 'tasks', 'done', 'supervisor', 'outro'] as const;
/** First frame of each scene: the dissolves overlap neighbours by T frames. */
const START = Object.fromEntries(
  ORDER.map((k, i) => [k, ORDER.slice(0, i).reduce((sum, p) => sum + D[p], 0) - i * T]),
) as Record<(typeof ORDER)[number], number>;
export const KATO_FRAMES = START.outro + D.outro;

/** Step of the story shown in the header pill, sliding across each scene change. */
const STEP_AT: Array<[keyof typeof START, number]> = [
  ['reporter', 0],
  ['ticket', 1],
  ['staff', 2],
  ['done', 3],
  ['supervisor', 4],
];

const StepsOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  let active = 0;
  for (const [scene, step] of STEP_AT) {
    const s = START[scene];
    active = interpolate(frame, [s - 4, s + 16], [active, step], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut });
  }
  // A pushed-in handset reaches the top of the frame, so the pill gets out of its way.
  const pushed = Math.max(
    ...(Object.keys(FOCUS) as Array<keyof typeof FOCUS>).map(
      (k) => focusAt(CLIPS[k], TL[k], FOCUS[k], frame - START[k], FPS).amount,
    ),
  );
  const opacity =
    (1 - pushed) *
    Math.min(
      interpolate(frame, [START.reporter, START.reporter + T], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
      interpolate(frame, [START.outro, START.outro + T], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    );
  return (
    <AbsoluteFill style={{ alignItems: 'center', opacity, pointerEvents: 'none' }}>
      <div style={{ marginTop: 26 }}>
        <Steps active={active} />
      </div>
    </AbsoluteFill>
  );
};

export const KatoDemo: React.FC = () => {
  const supervisor = CLIPS.supervisor;
  return (
    <AbsoluteFill>
      <Backdrop />
      <TransitionSeries name="Scenes">
        <TransitionSeries.Sequence name="Pembuka" durationInFrames={D.intro}>
          <Intro />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />

        <TransitionSeries.Sequence name="Pelapor" durationInFrames={D.reporter}>
          <PhoneScene
            clip="reporter"
            segments={SEG.reporter}
            side="left"
            cues={[
              { at: 0.2, title: 'Pindai QR di lokasi', body: 'Stiker QR di Lapang Voli membuka formulir dengan lokasi yang sudah terisi. Pelapor tidak perlu akun.' },
              { at: 'describe', title: 'Tulis masalahnya dengan kata-kata sendiri', body: 'Tidak ada kategori yang harus dipilih. Cukup ceritakan apa yang terlihat.' },
              { at: 'photo-camera-0.6', title: 'Foto langsung dari kamera', body: 'Foto wajib, dan hanya bisa diambil dari kamera di halaman ini, bukan dari galeri.' },
              { at: 'received', title: 'Laporan masuk', body: 'Pelapor mendapat halaman status untuk memantau penanganannya.' },
              { at: 'analysing', title: 'AI menganalisis keluhan', body: 'Model teks menentukan kategori, prioritas, ringkasan, dan tindakan untuk petugas.' },
              { at: 'analysis', title: 'Hasilnya tampil di halaman status', body: 'Pelapor langsung melihat kategori dan prioritas keluhannya, sebelum petugas datang.' },
            ]}
            focus={FOCUS.reporter}
            sounds={[
              { at: 'photo-shutter', src: 'shutter-modern', volume: 0.6 },
              { at: 'received', src: 'ding', volume: 0.4 },
            ]}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />

        <TransitionSeries.Sequence name="Tiket AI" durationInFrames={D.ticket}>
          <AiTicket />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />

        <TransitionSeries.Sequence name="Petugas: keluhan" durationInFrames={D.staff}>
          <PhoneScene
            clip="staff"
            segments={SEG.staff}
            side="right"
            cues={[
              { at: 0.3, title: 'Petugas masuk dari HP', body: 'Dimas, petugas kebersihan, memakai akun yang dibuat supervisor untuknya.' },
              { at: 'staff-home', title: 'Keluhan di lokasi ini sudah menunggu', body: 'Lengkap dengan prioritas, ringkasan AI, foto, dan tindakan yang disarankan.' },
              { at: 'claimed', title: 'Saya kerjakan sekarang', body: 'Status berubah jadi diproses, dan pelapor bisa melihatnya.' },
              { at: 'proof-camera', title: 'Selesai? Foto buktinya', body: 'Keluhan hanya bisa ditutup dengan foto bukti dari kamera.' },
              { at: 'proof-described', title: 'AI mendeskripsikan foto bukti', body: 'Deskripsinya untuk dibaca supervisor. Yang menutup laporan tetap petugas.' },
              { at: 'resolved', title: 'Laporan ditutup', body: 'Setiap langkah tercatat di log aktivitas.' },
            ]}
            focus={FOCUS.staff}
            sounds={[
              { at: 'proof-shutter', src: 'shutter-modern', volume: 0.6 },
              { at: 'resolved', src: 'ding', volume: 0.4 },
            ]}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />

        <TransitionSeries.Sequence name="Petugas: tugas harian" durationInFrames={D.tasks}>
          <PhoneScene
            clip="tasks"
            segments={SEG.tasks}
            side="left"
            cues={[
              { at: 0.3, title: 'Tugas harian', body: 'Enam tugas yang sama di setiap lokasi. Tiap tugas difoto dan dikirim sendiri.' },
              { at: 'task-camera', title: 'Foto diberi cap otomatis', body: 'Nama petugas, lokasi, jam server, dan GPS tercetak di fotonya.' },
              { at: 'task-ready', title: 'Catatan singkat, lalu kirim', body: 'Laporan dari luar area kampus tetap diterima, tetapi ditandai untuk supervisor.' },
              { at: 'task-sent', title: 'Terkirim', body: 'Tugas ini langsung masuk rekap harian supervisor.' },
            ]}
            focus={FOCUS.tasks}
            sounds={[
              { at: 'task-shutter', src: 'shutter-modern', volume: 0.6 },
              { at: 'task-sent', src: 'ding', volume: 0.4 },
            ]}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />

        <TransitionSeries.Sequence name="Pelapor: selesai" durationInFrames={D.done}>
          <PhoneScene
            clip="done"
            segments={SEG.done}
            side="right"
            cues={[{ at: 0.1, title: 'Pelapor melihat hasilnya', body: 'Status di HP-nya kini Selesai ditangani, lengkap dengan nama petugasnya.' }]}
            focus={FOCUS.done}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />

        <TransitionSeries.Sequence name="Dashboard supervisor" durationInFrames={D.supervisor}>
          <BrowserScene
            clip="supervisor"
            segments={SEG.supervisor}
            url="ai-complaint.yvrtz.workers.dev/supervisor"
            cues={[
              { at: 'overview-0.4', title: 'Dashboard supervisor', body: 'Kondisi kampus hari ini dan 30 hari terakhir dalam satu layar.' },
              { at: 'summary', title: 'Ringkasan harian dari AI', body: 'Dibuat otomatis pukul 17.00 WIB, atau kapan saja lewat tombol Buat ulang.' },
              { at: 'kpi', title: 'Angka 30 hari terakhir', body: 'Persentase selesai, prioritas tinggi, dan rata-rata waktu penyelesaian.' },
              { at: 'charts-complaints', title: 'Di mana dan kapan keluhan muncul', body: 'Gedung per jenis masalah, jam masuk, dan komposisi prioritas per hari.' },
              { at: 'charts-staff', title: 'Kerja petugas per area', body: 'Area yang sudah dikerjakan dan tugas yang dilaporkan di tiap gedung.' },
              { at: 'complaints-today', title: 'Keluhan hari ini', body: 'Daftar bisa disaring menurut waktu, status, dan prioritas.' },
              { at: 'complaint', title: 'Jejak lengkap satu keluhan', body: 'Foto pelapor, foto bukti, deskripsi AI, dan nama petugas yang menangani.' },
              { at: 'cleaning', title: 'Rekap harian petugas', body: 'Laporan yang dikirim dari luar kampus atau tanpa GPS langsung ditandai.' },
              { at: 'cleaning-table', title: 'Area mana yang sudah dikerjakan', body: 'Per tugas: sudah atau belum, oleh siapa, jam berapa. Rekapnya bisa dicetak.' },
              { at: 'activity', title: 'Log aktivitas', body: 'Setiap tindakan tercatat dengan nama pelaku dan waktunya.' },
              { at: 'bot-open', title: 'Tanya Kato Bot', body: 'Supervisor bertanya dengan bahasa sehari-hari.' },
              { at: 'bot-answer', title: 'Angkanya diambil dari data laporan', body: 'Kato Bot memilih hitungan yang dibutuhkan, menjalankannya, lalu menjawab dari hasilnya.' },
            ]}
            focus={[
              { from: 'summary', to: 'summary+5.8', box: boxOf(supervisor, 'summary'), scale: 1.3 },
              { from: 'complaint', to: 'cleaning-2.8', box: boxOf(supervisor, 'complaint'), scale: 1.3 },
              { from: 'bot-asked', to: 'end', box: boxOf(supervisor, 'bot-answer'), scale: 1.5 },
            ]}
          />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={fadeTiming} />

        <TransitionSeries.Sequence name="Penutup" durationInFrames={D.outro}>
          <Outro />
        </TransitionSeries.Sequence>
      </TransitionSeries>

      <StepsOverlay />

      <Track name="Music">
        {/* The track is 164 s; a second pass from its build-up carries the rest, crossfaded. */}
        <Audio
          name="Musik 1"
          src={staticFile('audio/musik.mp3')}
          durationInFrames={Math.min(KATO_FRAMES, 160 * FPS)}
          volume={(f) =>
            MUSIC *
            interpolate(f, [0, 30, 157 * FPS, 160 * FPS], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
          }
        />
      </Track>
      {KATO_FRAMES > 157 * FPS && (
        <Track name="Music 2">
          <Audio
            name="Musik 2"
            src={staticFile('audio/musik.mp3')}
            from={157 * FPS}
            trimBefore={24 * FPS}
            durationInFrames={KATO_FRAMES - 157 * FPS}
            volume={(f) =>
              MUSIC *
              interpolate(f, [0, 3 * FPS, KATO_FRAMES - 157 * FPS - 3 * FPS, KATO_FRAMES - 157 * FPS], [0, 1, 1, 0], {
                extrapolateLeft: 'clamp',
                extrapolateRight: 'clamp',
              })
            }
          />
        </Track>
      )}
    </AbsoluteFill>
  );
};
