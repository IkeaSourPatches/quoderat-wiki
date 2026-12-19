// Ruler-and-compass constructions drawn by the summon reveal. Pure geometry and timing, no DOM,
// so scripts/check-reveal.mjs can verify that every figure is exact.
//
// The reveal escalates through four real constructions. Each one is only drawn if the batch is
// good enough to reach it, so how far the figure goes is an honest telegraph of the best reward:
//   1. Bisect the quadrants to inscribe an octagon.
//   2. Cut the radius in the golden ratio to step out a decagon.
//   3. Find the regular 17-gon by Richmond's construction.
//   4. Interleave three octagons to close a regular 24-gon.
//
// Everything lives in a 1000 × 1000 box with y pointing down, centred on O = (500, 500).
// Angles are canvas angles: 0 points right and positive angles turn clockwise on screen.

export type Pt = readonly [number, number];
export type Role = 'guide' | 'figure';
export type Shape =
  | { kind: 'line'; a: Pt; b: Pt }
  | { kind: 'arc'; c: Pt; r: number; a0: number; a1: number }
  | { kind: 'poly'; pts: Pt[] };
/** A stroke inside one stage. Times are seconds from the stage's start, at speed 1. */
export type Step = Shape & { role: Role; at: number; dur: number; compass?: boolean };
/** A point that appears during a stage; `side` overrides which way its label sits. */
export type Mark = { p: Pt; at: number; label?: string; side?: Pt };
export type Stage = { steps: Step[]; marks: Mark[]; length: number };

const TAU = Math.PI * 2;
export const O: Pt = [500, 500];
export const onCircle = (c: Pt, r: number, a: number): Pt => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
export const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const dir = (from: Pt, to: Pt) => Math.atan2(to[1] - from[1], to[0] - from[0]);
const line = (a: Pt, b: Pt, role: Role, at: number, dur: number): Step => ({ kind: 'line', a, b, role, at, dur });
const arc = (c: Pt, r: number, a0: number, a1: number, at: number, dur: number): Step => ({
  kind: 'arc',
  c,
  r,
  a0,
  a1,
  role: 'guide',
  at,
  dur,
  compass: true,
});
const poly = (pts: Pt[], role: Role, at: number, dur: number) => ({ kind: 'poly' as const, pts, role, at, dur });
/** Invert the cubic ease-in-out used by the pencil in revealCanvas. */
const timeAt = (s: Step, u: number) => s.at + (u < 0.5 ? Math.cbrt(u / 4) : 1 - Math.cbrt((1 - u) / 4)) * s.dur;
/** When a compass sweep passes a given angle, so a mark can appear as the pencil crosses it. */
const crossing = (s: Step, angle: number) => {
  if (s.kind !== 'arc') return s.at;
  const span = s.a1 - s.a0,
    sign = Math.sign(span) || 1;
  const turned = (((sign * (angle - s.a0)) % TAU) + TAU) % TAU;
  return timeAt(s, Math.min(1, turned / Math.abs(span)));
};

const regular = (n: number, r: number) =>
  Array.from({ length: n }, (_, i) => onCircle(O, r, -Math.PI / 2 + (i * TAU) / n));
/** Trace one closed circuit, including the starting vertex again at the end. */
const circuit = (points: Pt[], step = 1, start = 0) => {
  const out = [points[start]];
  let i = start;
  do {
    i = (i + step) % points.length;
    out.push(points[i]);
  } while (i !== start);
  return out;
};
const NICK = 0.17; // how far a marking arc runs past the point it marks

// 1. Two equal arcs about adjacent ends of the perpendicular diameters meet at O and X.
// OX bisects the quadrant. Its perpendicular gives the other two missing corners.
export const R1 = 186;
export const OCTAGON = regular(8, R1);
const [A, B, C, D, E, F, G, H] = OCTAGON;
const X: Pt = [C[0], A[1]];
const fromC = arc(C, R1, Math.PI, 1.5 * Math.PI + NICK, 0.94, 0.25);
const bisector = line(X, F, 'guide', 1.2, 0.21);
const OCTAGON_STAGE: Stage = {
  steps: [
    arc(O, R1, -Math.PI / 2, 1.5 * Math.PI, 0, 0.44),
    line(A, E, 'guide', 0.44, 0.16),
    line(G, C, 'guide', 0.44, 0.16),
    arc(A, R1, Math.PI / 2, -NICK, 0.62, 0.25),
    fromC,
    bisector,
    line(D, H, 'guide', 1.31, 0.19),
    poly(circuit(OCTAGON, 2), 'figure', 1.42, 0.32),
    poly(circuit(OCTAGON, 2, 1), 'figure', 1.55, 0.32),
    poly(circuit(OCTAGON), 'figure', 1.68, 0.34),
  ],
  marks: [
    { p: A, at: 0, label: 'A' },
    { p: E, at: 0.6 },
    { p: G, at: 0.44 },
    { p: C, at: 0.6, label: 'C', side: [1, 0] },
    { p: X, at: crossing(fromC, dir(C, X)), label: 'X' },
    { p: B, at: timeAt(bisector, dist(X, B) / dist(X, F)), label: 'B', side: [0, -1] },
    { p: F, at: 1.41 },
    { p: D, at: 1.31 },
    { p: H, at: 1.5 },
  ],
  length: 2.05,
};

// 2. Ptolemy's construction. M bisects the right radius. The arc about M through P
// meets the diameter at N. ON is the side of the decagon. Mark two steps either
// way from P, then reflect those five points through O to complete both pentagrams.
export const R2 = 252;
export const DECAGON = regular(10, R2);
export const P = DECAGON[0];
export const M: Pt = [O[0] + R2 / 2, O[1]];
const rM = dist(M, P);
export const N: Pt = [M[0] - rM, O[1]];
export const DECAGON_SIDE = dist(O, N);
const [, V1, V2, V3, V4, V5, V6, V7, V8, V9] = DECAGON;
const fromP = arc(P, DECAGON_SIDE, dir(P, V1) - NICK, dir(P, V9) + NICK, 0.96, 0.24);
const DECAGON_STAGE: Stage = {
  steps: [
    arc(O, R2, -Math.PI / 2, 1.5 * Math.PI, 0.02, 0.36),
    line([O[0] - R2, O[1]], [O[0] + R2, O[1]], 'guide', 0.39, 0.17),
    line(P, V5, 'guide', 0.39, 0.17),
    arc(M, rM, dir(M, P), -Math.PI, 0.59, 0.26),
    line(O, N, 'guide', 0.85, 0.11),
    fromP,
    arc(V9, DECAGON_SIDE, dir(V9, V8) - NICK, dir(V9, V8) + NICK, 1.25, 0.11),
    arc(V1, DECAGON_SIDE, dir(V1, V2) + NICK, dir(V1, V2) - NICK, 1.44, 0.11),
    line(V9, V4, 'guide', 1.37, 0.14),
    line(V1, V6, 'guide', 1.37, 0.14),
    line(V8, V3, 'guide', 1.56, 0.14),
    line(V2, V7, 'guide', 1.56, 0.14),
    poly(circuit(DECAGON, 4), 'figure', 1.61, 0.32),
    poly(circuit(DECAGON, 4, 5), 'figure', 1.68, 0.32),
    poly(circuit(DECAGON), 'figure', 1.76, 0.32),
  ],
  marks: [
    { p: P, at: 0.02, label: 'P' },
    { p: V5, at: 0.56 },
    { p: M, at: 0.56, label: 'M' },
    { p: N, at: 0.85, label: 'N' },
    { p: V1, at: crossing(fromP, dir(P, V1)) },
    { p: V9, at: crossing(fromP, dir(P, V9)) },
    { p: V8, at: 1.305 },
    { p: V2, at: 1.495 },
    { p: V4, at: 1.51 },
    { p: V6, at: 1.51 },
    { p: V3, at: 1.7 },
    { p: V7, at: 1.7 },
  ],
  length: 2.1,
};

// 3. The regular 17-gon by Richmond's construction (1893). OJ is a quarter of OB; angle OJE is a
// quarter of angle OJP0; angle EJF is 45°. The circle on FP0 cuts OB at K, and the circle about E
// through K cuts the diameter at N3 and N5, directly below the vertices P3 and P5.
export const R3 = 320;
export const P0: Pt = [500 + R3, 500];
export const J: Pt = [500, 500 - R3 / 4];
const quarter =
  Math.acos(((O[0] - J[0]) * (P0[0] - J[0]) + (O[1] - J[1]) * (P0[1] - J[1])) / (dist(J, O) * dist(J, P0))) / 4;
export const E17: Pt = [500 + dist(J, O) * Math.tan(quarter), 500];
export const F17: Pt = [500 - dist(J, O) * Math.tan(Math.PI / 4 - quarter), 500];
const cF: Pt = [(F17[0] + P0[0]) / 2, 500],
  rF = (P0[0] - F17[0]) / 2;
export const K: Pt = [500, 500 - Math.sqrt(rF * rF - (cF[0] - 500) ** 2)];
const rE = dist(E17, K);
export const N3: Pt = [E17[0] + rE, 500],
  N5: Pt = [E17[0] - rE, 500];
export const P3: Pt = [N3[0], 500 - Math.sqrt(R3 * R3 - (N3[0] - 500) ** 2)];
export const P5: Pt = [N5[0], 500 - Math.sqrt(R3 * R3 - (N5[0] - 500) ** 2)];
/** Vertices counter-clockwise on screen from P0, so vertex k is P_k in Richmond's naming. */
export const HEPTADECAGON: Pt[] = Array.from({ length: 17 }, (_, k) => onCircle(O, R3, (-k * TAU) / 17));
export const STAR_STEP = 7;
export const STAR17: Pt[] = circuit(HEPTADECAGON, STAR_STEP);
const onFP0 = arc(cF, rF, 0, -Math.PI, 1, 0.26);
const aboutE = arc(E17, rE, 0, -Math.PI, 1.3, 0.26);
const RICHMOND: Stage = {
  steps: [
    arc(O, R3, 0, -TAU, 0.05, 0.38),
    line([500 - R3, 500], P0, 'guide', 0.45, 0.16),
    line([500, 500 - R3], [500, 500 + R3], 'guide', 0.45, 0.16),
    line(J, P0, 'guide', 0.64, 0.1),
    line(J, E17, 'guide', 0.76, 0.1),
    line(J, F17, 'guide', 0.88, 0.1),
    onFP0,
    aboutE,
    line(N3, P3, 'guide', 1.58, 0.12),
    line(N5, P5, 'guide', 1.58, 0.12),
    poly(STAR17, 'figure', 1.92, 0.52),
    poly(circuit(HEPTADECAGON), 'figure', 2.14, 0.33),
  ],
  marks: [
    { p: J, at: 0.62, label: 'J', side: [-1, 0] },
    { p: E17, at: 0.86, label: 'E' },
    { p: F17, at: 0.98, label: 'F' },
    { p: K, at: crossing(onFP0, dir(cF, K)), label: 'K', side: [1, 0] },
    { p: N3, at: 1.3, label: 'N₃' },
    { p: N5, at: 1.56, label: 'N₅' },
    ...HEPTADECAGON.map((p, k) => ({
      p,
      at: 1.7 + k * 0.014,
      label: k === 0 ? 'P₀' : k === 3 ? 'P₃' : k === 5 ? 'P₅' : undefined,
    })),
  ],
  length: 2.5,
};

// 4. Project the opening octagon onto the outer circle. A radius-length chord
// turns 60°, which is one 45° octagon step plus 15°. The two rotations by ±60°
// fill the two gaps between each pair of original vertices. Step 5 visits all 24.
export const R4 = 424;
export const ICOSITETRAGON = regular(24, R4);
const outer = ICOSITETRAGON;
const north = outer[0],
  south = outer[12];
const fromNorth = arc(north, R4, Math.PI / 6 - NICK, (5 * Math.PI) / 6 + NICK, 0.72, 0.36);
const fromSouth = arc(south, R4, (-5 * Math.PI) / 6 - NICK, -Math.PI / 6 + NICK, 1.17, 0.36);
const rotatedOctagons = [
  poly(circuit(outer, 3, 4), 'guide', 1.55, 0.41),
  poly(circuit(outer, 3, 20), 'guide', 1.67, 0.41),
];
const OUTER_STAGE: Stage = {
  steps: [
    arc(O, R4, -Math.PI / 2, 1.5 * Math.PI, 0.02, 0.42),
    ...OCTAGON.map((p, i) => line(p, outer[i * 3], 'guide', 0.44 + (i % 4) * 0.03, 0.16)),
    poly(circuit(outer, 3), 'guide', 0.62, 0.33),
    fromNorth,
    fromSouth,
    ...rotatedOctagons,
    poly(circuit(outer, 5), 'figure', 2.02, 0.74),
    poly(circuit(outer), 'figure', 2.37, 0.43),
  ],
  marks: [
    ...OCTAGON.map((_, i) => ({ p: outer[i * 3], at: 0.6 + (i % 4) * 0.03, label: i === 0 ? 'A' : undefined })),
    { p: outer[4], at: crossing(fromNorth, dir(north, outer[4])), label: 'B' },
    { p: outer[20], at: crossing(fromNorth, dir(north, outer[20])), label: 'C' },
    { p: outer[16], at: crossing(fromSouth, dir(south, outer[16])) },
    { p: outer[8], at: crossing(fromSouth, dir(south, outer[8])) },
    // The sweeps already marked the first and opposite vertices of each octagon.
    ...rotatedOctagons.flatMap((s) => [1, 2, 3, 5, 6, 7].map((i) => ({ p: s.pts[i], at: timeAt(s, i / 8) }))),
  ],
  length: 2.85,
};

export const STAGES: Stage[] = [OCTAGON_STAGE, DECAGON_STAGE, RICHMOND, OUTER_STAGE];

/** Keep the idle and halo paths in sync with the inked figures, omitting construction guides. */
export const FIGURES: { polys: Pt[][]; circles: [Pt, number][] }[] = STAGES.map((stage, i) => ({
  polys: stage.steps.flatMap((s) => (s.kind === 'poly' && s.role === 'figure' ? [s.pts] : [])),
  circles: [[O, [R1, R2, R3, R4][i]]],
}));
const fmt = (n: number) => +n.toFixed(2);
export const figurePaths = (stage: number): string[] => {
  const f = FIGURES[stage];
  return [
    ...f.circles.map(
      ([c, r]) => `M${fmt(c[0] - r)} ${fmt(c[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`,
    ),
    ...f.polys.map((pts) => 'M' + pts.map((p) => `${fmt(p[0])} ${fmt(p[1])}`).join('L')),
  ];
};

// Playback. Earlier stages speed up when more follow, so a long build still lands in about nine
// seconds; the pause after each stage is where the figure either closes or breaks open.
export const PAUSE = 0.24,
  CLOSE = 0.5,
  COLLAPSE = 0.36;
export const SPEEDS: Record<1 | 2 | 3 | 4, number[]> = {
  1: [1.1],
  2: [1.25, 1.05],
  3: [1.45, 1.3, 1.05],
  4: [1.7, 1.55, 1.3, 1],
};
export type Timed = Step & { stage: number; t0: number; t1: number };
export type TimedMark = Mark & { stage: number; t: number };
export type Schedule = {
  steps: Timed[];
  marks: TimedMark[];
  stages: { t0: number; t1: number }[];
  /** The figure stops growing and is stamped. */
  close: number;
  /** The figure starts collapsing into its centre. */
  collapse: number;
  /** The collapse ends in the burst that deals the cards. */
  burst: number;
};

export function schedule(count: 1 | 2 | 3 | 4): Schedule {
  if (![1, 2, 3, 4].includes(count)) throw new Error('A summon draws one to four stages');
  const steps: Timed[] = [],
    marks: TimedMark[] = [],
    stages: { t0: number; t1: number }[] = [];
  let t = 0;
  STAGES.slice(0, count).forEach((stage, s) => {
    const speed = SPEEDS[count][s],
      t0 = t;
    for (const step of stage.steps)
      steps.push({ ...step, stage: s, t0: t0 + step.at / speed, t1: t0 + (step.at + step.dur) / speed });
    for (const mark of stage.marks) marks.push({ ...mark, stage: s, t: t0 + mark.at / speed });
    stages.push({ t0, t1: t0 + stage.length / speed });
    t = t0 + stage.length / speed + PAUSE;
  });
  const close = t,
    collapse = close + CLOSE;
  return { steps, marks, stages, close, collapse, burst: collapse + COLLAPSE };
}
