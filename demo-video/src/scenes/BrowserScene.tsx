import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLIPS, type ClipName, type Segment, timeline } from '../clips';
import { Captions, type Cue, type Focus, Sounds, type Sound, useFocus } from '../parts/Cues';
import { ScreenVideo } from '../parts/ScreenVideo';
import { C, easeOut, fontFamily } from '../theme';

const BAR = 44;
/** The window is drawn at the recording's CSS size (1440 × 900) and scaled to fit above the caption. */
const FIT = 0.85;
const TOP = 112;

/**
 * A desktop recording in a browser window. Zooms happen inside the window, so
 * the window itself stays put; the caption runs under it and never covers the page.
 */
export const BrowserScene: React.FC<{
  clip: ClipName;
  segments: Segment[];
  cues: Cue[];
  focus?: Focus[];
  sounds?: Sound[];
  url: string;
}> = ({ clip: name, segments, cues, focus = [], sounds = [], url }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const clip = CLIPS[name];
  const tl = timeline(clip, segments, fps);
  const W = clip.viewport.width;
  const H = clip.viewport.height;

  const enter = interpolate(frame, [0, 26], [0, 1], { extrapolateRight: 'clamp', easing: easeOut });

  const { amount, f } = useFocus(clip, tl, focus);
  let zoom = 1;
  let tx = 0;
  let ty = 0;
  if (f) {
    // Never so close that the box itself no longer fits in the window.
    const scale = Math.min(f.scale, (0.96 * W) / f.box.width, (0.96 * H) / f.box.height);
    zoom = 1 + (scale - 1) * amount;
    const limitX = ((zoom - 1) * W) / 2;
    const limitY = ((zoom - 1) * H) / 2;
    // Toward the box's centre, never so far that the page's edge shows.
    tx = Math.max(-limitX, Math.min(limitX, -(f.box.x + f.box.width / 2 - W / 2) * zoom));
    ty = Math.max(-limitY, Math.min(limitY, -(f.box.y + f.box.height / 2 - H / 2) * zoom));
  }

  const left = (width - W * FIT) / 2;
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left,
          top: TOP,
          width: W,
          height: H + BAR,
          transformOrigin: '0 0',
          scale: String(FIT),
          borderRadius: 18,
          overflow: 'hidden',
          background: '#000',
          border: '1px solid rgba(255,255,255,0.16)',
          boxShadow: '0 40px 100px rgba(0,0,0,0.7), 0 10px 24px rgba(0,0,0,0.45)',
          opacity: enter,
          translate: `0px ${(1 - enter) * 60}px`,
          filter: `blur(${(1 - enter) * 12}px)`,
        }}
      >
        <div
          style={{
            height: BAR,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#161618',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            fontFamily,
          }}
        >
          <div
            style={{
              padding: '6px 22px',
              borderRadius: 999,
              background: 'rgba(255,255,255,0.07)',
              color: C.mute,
              fontSize: 17,
              letterSpacing: '-0.01em',
            }}
          >
            {url}
          </div>
        </div>
        <div style={{ position: 'relative', width: W, height: H, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, translate: `${tx}px ${ty}px`, scale: String(zoom) }}>
            <ScreenVideo clip={clip} tl={tl} />
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', left, top: TOP + (H + BAR) * FIT + 22, width: W * FIT, height: 130, opacity: enter }}>
        <Captions clip={clip} tl={tl} cues={cues} size="lower" />
      </div>

      <Sounds clip={clip} tl={tl} sounds={sounds} />
    </AbsoluteFill>
  );
};
