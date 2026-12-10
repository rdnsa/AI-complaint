import { Audio } from '@remotion/media';
import { interpolate, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { type Box, type Clip, type ClipTime, resolve, type Timeline } from '../clips';
import { C, easeInOut, easeOut, fontFamily } from '../theme';

/** One caption: what the viewer should notice from this moment of the recording on. */
export type Cue = { at: ClipTime; title: string; body?: string };

/** Scene frame of a moment that must stay in the cut. */
export function frameAt(clip: Clip, tl: Timeline, t: ClipTime): number {
  const f = tl.frameOf(resolve(clip, t));
  if (f === null) throw new Error(`${clip.name}: ${t} falls in a part that was cut`);
  return f;
}

/** The cues stacked in one box (give it a size); each enters sharpening out of a blur, the previous one fades. */
export const Captions: React.FC<{
  clip: Clip;
  tl: Timeline;
  cues: Cue[];
  size?: 'side' | 'lower';
}> = ({ clip, tl, cues, size = 'side' }) => {
  const frame = useCurrentFrame();
  const starts = cues.map((c) => frameAt(clip, tl, c.at));
  const side = size === 'side';
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', fontFamily }}>
      {cues.map((cue, i) => {
        const start = starts[i];
        const end = starts[i + 1] ?? tl.frames + 30;
        if (frame < start - 1 || frame > end + 12) return null;
        const enter = interpolate(frame, [start, start + 22], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: easeOut,
        });
        const leave = interpolate(frame, [end - 4, end + 8], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        return (
          <div
            key={i}
            style={{
              // Every cue fills the box: centred beside a phone, top-aligned under a browser window.
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: side ? 'center' : 'flex-start',
              opacity: enter * leave,
              translate: `0px ${(1 - enter) * 26}px`,
              filter: `blur(${(1 - enter) * 10}px)`,
            }}
          >
            <div
              style={{
                fontSize: side ? 62 : 40,
                fontWeight: 300,
                letterSpacing: '-0.025em',
                lineHeight: 1.08,
                color: C.ink,
                textWrap: 'balance',
              }}
            >
              {cue.title}
            </div>
            {cue.body && (
              <div
                style={{
                  marginTop: side ? 22 : 10,
                  fontSize: side ? 33 : 27,
                  fontWeight: 400,
                  lineHeight: 1.42,
                  color: C.mute,
                  textWrap: 'pretty',
                }}
              >
                {cue.body}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

/** A sound on a moment of the recording, if that moment is in the cut. */
export type Sound = { at: ClipTime; src: 'mouse-click' | 'shutter-modern' | 'ding' | 'switch'; volume?: number };

export const Sounds: React.FC<{ clip: Clip; tl: Timeline; sounds: Sound[]; taps?: boolean }> = ({
  clip,
  tl,
  sounds,
  taps = true,
}) => {
  const all: Sound[] = [
    ...(taps ? (clip.taps ?? []).map((t): Sound => ({ at: t, src: 'mouse-click', volume: 0.4 })) : []),
    ...sounds,
  ];
  return (
    <>
      {all.map((s, i) => {
        const f = tl.frameOf(resolve(clip, s.at));
        return f === null ? null : (
          <Audio key={i} name={`${s.src} ${i + 1}`} src={staticFile(`audio/${s.src}.wav`)} from={f} volume={s.volume ?? 0.4} />
        );
      })}
    </>
  );
};

/** A slow push-in on part of the screen, held, then released. */
export type Focus = { from: ClipTime; to: ClipTime; box: Box; scale: number };

/** How far into its focus windows a scene is at `frame` (0 outside, 1 when fully pushed in). */
export function focusAt(clip: Clip, tl: Timeline, focus: Focus[], frame: number, fps: number) {
  const ramp = Math.round(0.8 * fps);
  let best = { amount: 0, f: null as Focus | null };
  for (const f of focus) {
    const a = frameAt(clip, tl, f.from);
    const b = frameAt(clip, tl, f.to);
    const amount = Math.min(
      interpolate(frame, [a, a + ramp], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut }),
      interpolate(frame, [b - ramp, b], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeInOut }),
    );
    if (amount > best.amount) best = { amount, f };
  }
  return best;
}

export function useFocus(clip: Clip, tl: Timeline, focus: Focus[]) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return focusAt(clip, tl, focus, frame, fps);
}
