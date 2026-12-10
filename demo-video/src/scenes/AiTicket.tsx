import { AbsoluteFill, Interactive, interpolate, useCurrentFrame } from 'remotion';
import { REPORT } from '../clips';
import { C, easeInOut, easeOut, fontFamily, glass } from '../theme';

const PRIORITY = {
  // `rule` restates the prompt's priority rules (src/adapters/llm.ts) for the level shown.
  high: { label: 'Prioritas tinggi', color: C.red, rule: 'Tinggi berarti ada risiko keselamatan, atau lokasinya praktis tidak bisa dipakai.' },
  medium: {
    label: 'Prioritas sedang',
    color: C.amber,
    rule: 'Sedang berarti mengganggu, tetapi lokasinya masih bisa dipakai. Risiko keselamatan masuk prioritas tinggi.',
  },
  low: { label: 'Prioritas rendah', color: C.green, rule: 'Rendah berarti keluhan kecil atau bersifat antisipasi.' },
} as const;

const CATEGORY: Record<string, string> = {
  cleanliness: 'kebersihan',
  supplies: 'perlengkapan',
  damage: 'kerusakan',
  odor: 'bau',
  flooding: 'genangan',
  other: 'lainnya',
};

/** Phrases of the complaint underlined as the analysis reads it. */
const READ = ['penuh sampai meluber', 'berserakan', 'mulai bau'];

const rise = (frame: number, at: number) => {
  const p = interpolate(frame, [at, at + 22], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut });
  return { opacity: p, translate: `0px ${(1 - p) * 22}px`, filter: `blur(${(1 - p) * 8}px)` };
};

/** The complaint in its own words, with the phrases the analysis picks out underlined in turn. */
const Quote: React.FC<{ text: string; frame: number }> = ({ text, frame }) => {
  const pieces: Array<{ text: string; read: number }> = [];
  let rest = text;
  READ.forEach((phrase, i) => {
    const at = rest.indexOf(phrase);
    if (at < 0) return;
    pieces.push({ text: rest.slice(0, at), read: -1 }, { text: phrase, read: i });
    rest = rest.slice(at + phrase.length);
  });
  pieces.push({ text: rest, read: -1 });
  return (
    <>
      {pieces.map((p, i) => {
        if (p.read < 0) return <span key={i}>{p.text}</span>;
        const start = 40 + p.read * 16;
        const line = interpolate(frame, [start, start + 18], [0, 100], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut });
        return (
          <span
            key={i}
            style={{
              color: line > 0 ? C.ink : undefined,
              backgroundImage: `linear-gradient(${C.blue}, ${C.blue})`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: '0 100%',
              backgroundSize: `${line}% 4px`,
              paddingBottom: 4,
            }}
          >
            {p.text}
          </span>
        );
      })}
    </>
  );
};

/** Free text in, a work ticket out: what the text model returns for the recorded complaint. */
export const AiTicket: React.FC = () => {
  const frame = useCurrentFrame();
  const priority = PRIORITY[REPORT.priority];
  // The connector draws itself between the reading and the ticket.
  const link = interpolate(frame, [88, 118], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut });

  return (
    <AbsoluteFill style={{ fontFamily, color: C.ink }}>
      <Interactive.Div
        name="Ticket title"
        style={{
          position: 'absolute',
          left: 150,
          top: 150,
          fontSize: 76,
          fontWeight: 300,
          letterSpacing: '-0.03em',
          lineHeight: 1.05,
          ...rise(frame, 0),
        }}
      >
        Dari tulisan bebas jadi tiket kerja
      </Interactive.Div>

      <div style={{ position: 'absolute', left: 150, top: 340, width: 640, ...rise(frame, 12) }}>
        <div style={{ fontSize: 24, fontWeight: 500, color: C.faint }}>Ditulis pelapor</div>
        <div style={{ marginTop: 22, fontSize: 40, lineHeight: 1.42, color: C.mute, letterSpacing: '-0.01em' }}>
          “<Quote text={REPORT.description} frame={frame} />”
        </div>
      </div>

      <svg style={{ position: 'absolute', left: 820, top: 520, overflow: 'visible' }} width={160} height={40}>
        <line x1={0} y1={20} x2={150 * link} y2={20} stroke={C.blue} strokeWidth={3} strokeLinecap="round" />
        {link > 0.96 && <path d="M 138 10 L 152 20 L 138 30" fill="none" stroke={C.blue} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 1010,
          top: 300,
          width: 760,
          padding: '44px 48px 48px',
          borderRadius: 36,
          ...glass,
          ...rise(frame, 104),
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, ...rise(frame, 118) }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 26, fontWeight: 600, color: priority.color }}>
            <span style={{ width: 12, height: 12, borderRadius: 6, background: priority.color }} />
            {priority.label}
          </span>
          {REPORT.categories.map((c) => (
            <span
              key={c}
              style={{ fontSize: 24, padding: '6px 18px', borderRadius: 999, border: `1.5px solid ${C.hair}`, color: C.mute }}
            >
              {CATEGORY[c] ?? c}
            </span>
          ))}
        </div>

        <div style={{ marginTop: 36, ...rise(frame, 132) }}>
          <div style={{ fontSize: 22, fontWeight: 500, color: C.faint }}>Ringkasan</div>
          <div style={{ marginTop: 10, fontSize: 36, lineHeight: 1.3, letterSpacing: '-0.015em' }}>{REPORT.summary}</div>
        </div>

        <div style={{ marginTop: 34, padding: '24px 28px', borderRadius: 22, background: 'rgba(255,255,255,0.06)', ...rise(frame, 146) }}>
          <div style={{ fontSize: 22, fontWeight: 500, color: C.faint }}>Tindakan untuk petugas</div>
          <div style={{ marginTop: 10, fontSize: 29, lineHeight: 1.4, color: C.mute }}>{REPORT.recommendation}</div>
        </div>
      </div>

      <Interactive.Div
        name="Priority rule"
        style={{ position: 'absolute', left: 150, top: 930, fontSize: 28, color: C.faint, ...rise(frame, 170) }}
      >
        {priority.rule}
      </Interactive.Div>
    </AbsoluteFill>
  );
};
