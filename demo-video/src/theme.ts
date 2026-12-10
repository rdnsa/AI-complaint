import { loadFont } from '@remotion/google-fonts/Inter';
import { Easing } from 'remotion';

// Inter stands in for SF Pro, as in the app's own font stack (tailwind.config.js).
export const { fontFamily } = loadFont('normal', {
  weights: ['300', '400', '500', '600'],
  subsets: ['latin'],
});

/** Kato's dark theme (web/src/index.css): black ground, one blue, white ink at three strengths. */
export const C = {
  ground: '#000000',
  ink: '#f5f5f7',
  mute: 'rgba(245, 245, 247, 0.66)',
  faint: 'rgba(245, 245, 247, 0.4)',
  hair: 'rgba(255, 255, 255, 0.14)',
  blue: '#0a84ff',
  amber: '#ff9f0a',
  red: '#ff453a',
  green: '#30d158',
} as const;

/** Exponential ease-out for entrances; a softer in-out for camera moves. */
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** The app's liquid glass, as one surface: tint, blur, a rim lit at the top-left, a soft deep shadow. */
export const glass: React.CSSProperties = {
  background: 'rgba(28, 28, 30, 0.55)',
  backdropFilter: 'blur(36px) saturate(180%)',
  border: '1px solid rgba(255, 255, 255, 0.14)',
  boxShadow:
    'inset 0 1px 0 rgba(255,255,255,0.18), 0 24px 60px rgba(0,0,0,0.55), 0 6px 16px rgba(0,0,0,0.4)',
};
