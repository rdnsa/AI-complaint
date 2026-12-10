import { Video } from '@remotion/media';
import { interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Clip, Timeline } from '../clips';

/** Frames over which a cut inside a recording dissolves into the next kept stretch. */
const DISSOLVE = 8;

const Fade: React.FC<{ children: React.ReactNode; first: boolean }> = ({ children, first }) => {
  const frame = useCurrentFrame();
  const opacity = first ? 1 : interpolate(frame, [0, DISSOLVE], [0, 1], { extrapolateRight: 'clamp' });
  return <div style={{ position: 'absolute', inset: 0, opacity }}>{children}</div>;
};

/** The kept stretches of one recording, one after another, each dissolving into the next. */
export const ScreenVideo: React.FC<{ clip: Clip; tl: Timeline }> = ({ clip, tl }) => {
  const { fps } = useVideoConfig();
  return (
    <>
      {tl.parts.map((p, i) => (
        <Sequence
          key={i}
          name={`${clip.name} ${i + 1}`}
          from={p.start}
          // Plays on under the next stretch while it dissolves in.
          durationInFrames={p.frames + (i < tl.parts.length - 1 ? DISSOLVE : 0)}
          layout="none"
        >
          <Fade first={i === 0}>
            <Video
              src={staticFile(`capture/${clip.name}.mp4`)}
              trimBefore={Math.round(p.from * fps)}
              playbackRate={p.rate}
              muted
              objectFit="cover"
              style={{ width: '100%', height: '100%', display: 'block' }}
            />
          </Fade>
        </Sequence>
      ))}
    </>
  );
};
