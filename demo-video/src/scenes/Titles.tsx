import { AbsoluteFill, Img, Interactive, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Steps } from '../parts/Steps';
import { C, easeOut, fontFamily } from '../theme';

const rise = (frame: number, at: number, distance = 24) => {
  const p = interpolate(frame, [at, at + 26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut });
  return { opacity: p, translate: `0px ${(1 - p) * distance}px`, filter: `blur(${(1 - p) * 10}px)` };
};

const Mark: React.FC<{ size: number }> = ({ size }) => (
  <Img
    src={staticFile('logo.svg')}
    style={{ width: size, height: size, borderRadius: size * 0.22, boxShadow: '0 18px 40px rgba(0,0,0,0.6)' }}
  />
);

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  // The title is uncovered from its baseline up while it sharpens: the one moment of the opening.
  const reveal = interpolate(frame, [10, 44], [100, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut });
  return (
    <AbsoluteFill style={{ fontFamily, color: C.ink, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ ...rise(frame, 0, 16) }}>
        <Mark size={124} />
      </div>
      <Interactive.Div
        name="Intro title"
        style={{
          marginTop: 44,
          fontSize: 150,
          fontWeight: 300,
          letterSpacing: '-0.04em',
          lineHeight: 1,
          clipPath: `inset(${reveal}% -10% -10% -10%)`,
          filter: `blur(${reveal / 12}px)`,
        }}
      >
        Kato Report
      </Interactive.Div>
      <Interactive.Div
        name="Intro line"
        style={{ marginTop: 34, fontSize: 42, fontWeight: 400, color: C.mute, letterSpacing: '-0.01em', ...rise(frame, 30) }}
      >
        Laporan kebersihan dan fasilitas kampus, ditangani sampai selesai
      </Interactive.Div>
      <Interactive.Div
        name="Intro campus"
        style={{ position: 'absolute', bottom: 96, fontSize: 26, color: C.faint, ...rise(frame, 46) }}
      >
        Universitas Pendidikan Indonesia · Kampus Tasikmalaya
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily, color: C.ink, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 34, ...rise(frame, 0) }}>
        <Mark size={96} />
        <Interactive.Div name="Outro title" style={{ fontSize: 112, fontWeight: 300, letterSpacing: '-0.04em', lineHeight: 1 }}>
          Kato Report
        </Interactive.Div>
      </div>
      <div style={{ marginTop: 64, ...rise(frame, 14) }}>
        <Steps active={5} />
      </div>
      <Interactive.Div
        name="Outro url"
        style={{ marginTop: 60, fontSize: 40, fontWeight: 500, color: C.blue, letterSpacing: '-0.01em', ...rise(frame, 28) }}
      >
        ai-complaint.yvrtz.workers.dev
      </Interactive.Div>
      <Interactive.Div
        name="Credits"
        style={{
          position: 'absolute',
          bottom: 58,
          width: 1500,
          textAlign: 'center',
          fontSize: 19,
          lineHeight: 1.6,
          color: C.faint,
          ...rise(frame, 40, 10),
        }}
      >
        Direkam dari aplikasi asli di lingkungan demo: data contoh dan jawaban AI simulasi. Foto via Wikimedia Commons: Marshelec (CC BY-SA
        4.0), Sunolafjagtenben-hur dan GepeKuenz Yueam (CC0). Musik: Rafael Krux, Inspiring Advertising (CC BY 4.0).
      </Interactive.Div>
    </AbsoluteFill>
  );
};
