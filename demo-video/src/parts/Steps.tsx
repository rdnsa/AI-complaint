import { C, fontFamily, glass } from '../theme';

export const STEPS = ['Lapor', 'Analisis AI', 'Petugas', 'Selesai', 'Dashboard'] as const;
const ITEM = 196;

/**
 * Where the story is, as the app's own header pill: the current step on a
 * white capsule that slides between them. `active` may be fractional while it
 * slides; 5 (past the end) marks every step done.
 */
export const Steps: React.FC<{ active: number }> = ({ active }) => {
  const done = active >= STEPS.length;
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        padding: 6,
        borderRadius: 999,
        fontFamily,
        ...glass,
      }}
    >
      {!done && (
        <div
          style={{
            position: 'absolute',
            top: 6,
            left: 6,
            width: ITEM,
            height: 'calc(100% - 12px)',
            borderRadius: 999,
            background: C.ink,
            translate: `${active * ITEM}px 0px`,
          }}
        />
      )}
      {STEPS.map((label, i) => {
        const on = !done && Math.abs(active - i) < 0.5;
        return (
          <div
            key={label}
            style={{
              position: 'relative',
              width: ITEM,
              padding: '13px 0',
              textAlign: 'center',
              fontSize: 23,
              fontWeight: 500,
              letterSpacing: '-0.01em',
              color: on ? '#000' : i < active ? C.ink : C.faint,
            }}
          >
            {label}
          </div>
        );
      })}
    </div>
  );
};
