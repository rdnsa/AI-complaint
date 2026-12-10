/**
 * The recordings made by demo-video/capture/run.sh, and when each step of the
 * story happens in them. Re-running the capture moves every caption and zoom
 * with it, since they are placed on these marks rather than on fixed times.
 */
import done from '../public/capture/done.json';
import report from '../public/capture/report.json';
import reporter from '../public/capture/reporter.json';
import staff from '../public/capture/staff.json';
import supervisor from '../public/capture/supervisor.json';
import tasks from '../public/capture/tasks.json';

export type Box = { x: number; y: number; width: number; height: number };
export type Clip = {
  name: string;
  duration: number;
  viewport: { width: number; height: number };
  taps?: number[];
  marks: Record<string, { t: number; box?: Box }>;
};

export const CLIPS = { reporter, staff, tasks, done, supervisor } as Record<string, Clip>;
export type ClipName = 'reporter' | 'staff' | 'tasks' | 'done' | 'supervisor';

/** The complaint as the app stored it after the analysis. */
export const REPORT = report as {
  description: string;
  location_name?: string;
  categories: string[];
  priority: 'high' | 'medium' | 'low';
  summary: string;
  recommendation: string;
};

/** A point in a recording: seconds, or a mark name with an optional offset ("analysis+1.5"). */
export type ClipTime = number | string;

export function resolve(clip: Clip, time: ClipTime): number {
  if (typeof time === 'number') return time;
  if (time === 'end') return clip.duration;
  const [name, offset] = time.split(/(?=[+-]\d)/);
  const mark = clip.marks[name];
  if (!mark) throw new Error(`${clip.name}: no mark "${name}"`);
  return mark.t + (offset ? Number(offset) : 0);
}

export function boxOf(clip: Clip, name: string): Box {
  const box = clip.marks[name]?.box;
  if (!box) throw new Error(`${clip.name}: mark "${name}" has no box`);
  return box;
}

/** A stretch of a recording that stays in the video, played at its own speed. */
export type Segment = { from: ClipTime; to: ClipTime; rate?: number };

export type Timeline = {
  /** Frame in the scene where each kept stretch starts, with its clip range. */
  parts: Array<{ start: number; frames: number; from: number; to: number; rate: number }>;
  frames: number;
  /** Scene frame showing this clip time, or null when that moment was cut. */
  frameOf: (t: number) => number | null;
};

export function timeline(clip: Clip, segments: Segment[], fps: number): Timeline {
  let start = 0;
  const parts = segments.map((s) => {
    const from = resolve(clip, s.from);
    const to = resolve(clip, s.to);
    const rate = s.rate ?? 1;
    const frames = Math.round(((to - from) / rate) * fps);
    const part = { start, frames, from, to, rate };
    start += frames;
    return part;
  });
  return {
    parts,
    frames: start,
    frameOf: (t) => {
      const p = parts.find((q) => t >= q.from && t <= q.to);
      return p ? p.start + Math.round(((t - p.from) / p.rate) * fps) : null;
    },
  };
}
