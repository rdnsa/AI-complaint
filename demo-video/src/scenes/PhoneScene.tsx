import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLIPS, type ClipName, type Segment, timeline } from '../clips';
import { Captions, type Cue, type Focus, Sounds, type Sound, useFocus } from '../parts/Cues';
import { ScreenVideo } from '../parts/ScreenVideo';
import { easeOut } from '../theme';

/** The phone's screen on the canvas; the recordings are 412 × 839 CSS px (Pixel 7). */
const SCREEN_H = 872;
const BEZEL = 13;

/**
 * A phone recording in a handset, with the story told beside it. The camera
 * pushes in on the part of the screen a step is about, then lets go.
 */
export const PhoneScene: React.FC<{
  clip: ClipName;
  segments: Segment[];
  cues: Cue[];
  focus?: Focus[];
  sounds?: Sound[];
  side?: 'left' | 'right';
}> = ({ clip: name, segments, cues, focus = [], sounds = [], side = 'left' }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const clip = CLIPS[name];
  const tl = timeline(clip, segments, fps);
  const screenW = Math.round((SCREEN_H * clip.viewport.width) / clip.viewport.height);
  const k = SCREEN_H / clip.viewport.height;

  // The handset rises into place once, at the start of the scene.
  const enter = interpolate(frame, [0, 26], [0, 1], { extrapolateRight: 'clamp', easing: easeOut });

  const { amount, f } = useFocus(clip, tl, focus);
  let zoom = 1;
  let tx = 0;
  let ty = 0;
  if (f) {
    zoom = 1 + (f.scale - 1) * amount;
    // Bring the box's centre toward the middle of the handset.
    const cx = (f.box.x + f.box.width / 2) * k - screenW / 2;
    const cy = (f.box.y + f.box.height / 2) * k - SCREEN_H / 2;
    tx = -cx * zoom * 0.92 * amount;
    ty = -cy * zoom * 0.92 * amount;
  }

  const phoneX = side === 'left' ? 590 : width - 590;
  const textLeft = side === 'left' ? 1010 : 150;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: phoneX - screenW / 2 - BEZEL,
          top: 540 + 30 - SCREEN_H / 2 - BEZEL,
          width: screenW + BEZEL * 2,
          height: SCREEN_H + BEZEL * 2,
          borderRadius: 66,
          background: '#0b0b0d',
          border: '1.5px solid rgba(255,255,255,0.2)',
          boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22), 0 40px 90px rgba(0,0,0,0.7), 0 10px 24px rgba(0,0,0,0.5)',
          padding: BEZEL,
          opacity: enter,
          translate: `${tx}px ${ty + (1 - enter) * 70}px`,
          scale: String(zoom),
          filter: `blur(${(1 - enter) * 12}px)`,
        }}
      >
        <div style={{ position: 'relative', width: screenW, height: SCREEN_H, borderRadius: 53, overflow: 'hidden', background: '#000' }}>
          <ScreenVideo clip={clip} tl={tl} />
        </div>
      </div>

      <div style={{ position: 'absolute', left: textLeft, top: 200, width: 760, height: 720 }}>
        <Captions clip={clip} tl={tl} cues={cues} />
      </div>

      <Sounds clip={clip} tl={tl} sounds={sounds} />
    </AbsoluteFill>
  );
};

export const phoneFrames = (clip: ClipName, segments: Segment[], fps: number) => timeline(CLIPS[clip], segments, fps).frames;
