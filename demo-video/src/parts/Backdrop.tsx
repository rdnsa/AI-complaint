import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { C } from '../theme';

/**
 * The app's dark ground (--canvas, --aurora): black, with soft grey light and
 * shade that drifts slowly so the glass in front has something to bend.
 */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 260);
  return (
    <AbsoluteFill style={{ backgroundColor: C.ground, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          width: 1500,
          height: 1100,
          left: -300,
          top: -420,
          borderRadius: '50%',
          background: 'radial-gradient(closest-side, rgba(120,120,128,0.30), rgba(120,120,128,0))',
          translate: `${interpolate(drift, [-1, 1], [-60, 80])}px ${interpolate(drift, [-1, 1], [0, 50])}px`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 1300,
          height: 1000,
          right: -380,
          bottom: -460,
          borderRadius: '50%',
          background: 'radial-gradient(closest-side, rgba(90,90,96,0.24), rgba(90,90,96,0))',
          translate: `${interpolate(drift, [-1, 1], [40, -70])}px ${interpolate(drift, [-1, 1], [30, -20])}px`,
        }}
      />
    </AbsoluteFill>
  );
};
