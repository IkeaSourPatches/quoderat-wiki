// Ruler-and-compass constructions drawn by the summon reveal. Pure geometry and timing, no DOM,
// so scripts/check-reveal.mjs can verify that every figure is exact.
//
// The reveal escalates through four real constructions. Each one is only drawn if the batch is
// good enough to reach it, so how far the figure goes is an honest telegraph of the best reward:
//   1. Bisect the quadrants to inscribe an octagon.
//   2. Inscribe an equilateral triangle at each corner of a pentagon.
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

// Second circle intersection, with the compass centred at a point on the rim.
// Resolve the new radius into components parallel and perpendicular to the old one.
function stepChord(p: Pt, span: number, turn = 1): Pt {
  const x = p[0] - O[0],
    y = p[1] - O[1];
  const cos = 1 - (span * span) / (2 * (x * x + y * y)),
    sin = turn * Math.sqrt(1 - cos * cos);
  return [O[0] + x * cos - y * sin, O[1] + x * sin + y * cos];
}
const opposite = ([x, y]: Pt): Pt => [2 * O[0] - x, 2 * O[1] - y];
const mirror = ([x, y]: Pt): Pt => [x, 2 * O[1] - y];
const nick = (c: Pt, p: Pt, at: number, dur: number) => arc(c, dist(c, p), dir(c, p) - 0.2, dir(c, p) + 0.2, at, dur);
// Equal-radius arcs at each end of a segment locate its perpendicular bisector.
// The paired guide strokes run together while the compass follows the main sweep.
function midpointGuides(a: Pt, b: Pt, at: number, dur: number): Step[] {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    m: Pt = [a[0] + dx / 2, a[1] + dy / 2];
  const ends = [-1, 1].map((sign): Pt => [m[0] - sign * dy * 0.5, m[1] + sign * dx * 0.5]);
  return [
    ...ends.flatMap((p) => [a, b].map((c) => ({ ...nick(c, p, at, dur * 0.5), compass: false }))),
    line(ends[0], ends[1], 'guide', at + dur * 0.5, dur * 0.5),
  ];
}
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

// 1. Construct the perpendicular diameters, then bisect both upper quadrants.
export const R1 = 186;
const A: Pt = [500, 500 - R1],
  E = opposite(A),
  C: Pt = [500 + R1, 500],
  G = opposite(C);
const X: Pt = [C[0], A[1]],
  Y: Pt = [G[0], A[1]];
const B = onCircle(O, R1, dir(O, X)),
  H = onCircle(O, R1, dir(O, Y)),
  F = opposite(B),
  D = opposite(H);
export const OCTAGON = [A, B, C, D, E, F, G, H];
const fromC = nick(C, X, 0.9, 0.15),
  fromG = nick(G, Y, 1.1, 0.15);
const rightBisector = line(X, F, 'guide', 1.06, 0.21);
const leftBisector = line(Y, D, 'guide', 1.26, 0.21);
const OCTAGON_STAGE: Stage = {
  steps: [
    arc(O, R1, -Math.PI / 2, 1.5 * Math.PI, 0, 0.38),
    line(A, E, 'guide', 0.38, 0.14),
    ...midpointGuides(A, E, 0.52, 0.2),
    arc(A, R1, Math.PI + NICK, -NICK, 0.57, 0.28),
    fromC,
    fromG,
    rightBisector,
    leftBisector,
    poly(circuit(OCTAGON, 2), 'figure', 1.49, 0.28),
    poly(circuit(OCTAGON, 2, 1), 'figure', 1.61, 0.28),
    poly(circuit(OCTAGON), 'figure', 1.73, 0.29),
  ],
  marks: [
    { p: A, at: 0, label: 'A' },
    { p: E, at: 0.52 },
    { p: C, at: 0.62, label: 'C', side: [1, 0] },
    { p: G, at: 0.72 },
    { p: X, at: crossing(fromC, dir(C, X)), label: 'X' },
    { p: Y, at: crossing(fromG, dir(G, Y)), label: 'Y' },
    { p: B, at: timeAt(rightBisector, dist(X, B) / dist(X, F)), label: 'B', side: [0, -1] },
    { p: F, at: 1.27 },
    { p: H, at: timeAt(leftBisector, dist(Y, H) / dist(Y, D)) },
    { p: D, at: 1.47 },
  ],
  length: 2.05,
};

// 2. Ptolemy's construction gives the pentagon side PN. Swing a radius
// from each antipode to locate the other two corners of an equilateral
// triangle. Five such triangles give all fifteen vertices.
export const R2 = 252;
export const P: Pt = [500, 500 - R2];
export const M: Pt = [O[0] + R2 / 2, O[1]];
const rM = dist(M, P);
export const N: Pt = [M[0] - rM, O[1]];
const pentagonSide = dist(P, N);
const right = stepChord(P, pentagonSide),
  left = stepChord(P, pentagonSide, -1);
const pentagon = [P, right, stepChord(right, pentagonSide), stepChord(left, pentagonSide, -1), left];
const fromP = arc(P, pentagonSide, dir(P, right) - NICK, dir(P, left) + NICK, 0.77, 0.15);
const fromLeft = nick(left, pentagon[3], 0.94, 0.09);
const fromRight = nick(right, pentagon[2], 1.05, 0.09);
const antipodes = pentagon.map(opposite);
const triangleArcs = antipodes.map((c, i) => {
  const a = dir(c, O);
  return arc(c, R2, a - Math.PI / 3 - NICK, a + Math.PI / 3 + NICK, 1.23 + i * 0.102, 0.084);
});
// A pentagon step spans three sides and a triangle step spans five.
export const PENTADECAGON: Pt[] = Array(15);
pentagon.forEach((v, i) => {
  PENTADECAGON[i * 3] = v;
  PENTADECAGON[(i * 3 + 5) % 15] = stepChord(antipodes[i], R2, -1);
  PENTADECAGON[(i * 3 + 10) % 15] = stepChord(antipodes[i], R2);
});
const PENTADECAGON_STAGE: Stage = {
  steps: [
    arc(O, R2, -Math.PI / 2, 1.5 * Math.PI, 0.01, 0.3),
    line([O[0] - R2, O[1]], [O[0] + R2, O[1]], 'guide', 0.31, 0.13),
    line(P, antipodes[0], 'guide', 0.31, 0.13),
    ...midpointGuides(O, [O[0] + R2, O[1]], 0.44, 0.12),
    arc(M, rM, dir(M, P), -Math.PI, 0.57, 0.11),
    line(P, N, 'guide', 0.68, 0.08),
    fromP,
    fromLeft,
    fromRight,
    ...[1, 4, 3, 2].map((i) => line(pentagon[i], antipodes[i], 'guide', 1.11, 0.11)),
    poly(circuit(pentagon), 'guide', 1.12, 0.21),
    ...triangleArcs,
    ...triangleArcs.map((s, i) => poly(circuit(PENTADECAGON, 5, i * 3), 'guide', s.at + s.dur, 0.095)),
    ...[0, 1, 2].map((i) => poly(circuit(PENTADECAGON, 6, i), 'figure', 1.74 + 0.04 * i, 0.23)),
    poly(circuit(PENTADECAGON), 'figure', 1.85, 0.23),
  ],
  marks: [
    { p: P, at: 0.01, label: 'P' },
    { p: M, at: 0.53, label: 'M' },
    { p: N, at: 0.68, label: 'N' },
    { p: left, at: crossing(fromP, dir(P, left)) },
    { p: right, at: crossing(fromP, dir(P, right)) },
    { p: pentagon[3], at: crossing(fromLeft, dir(left, pentagon[3])) },
    { p: pentagon[2], at: crossing(fromRight, dir(right, pentagon[2])) },
    ...triangleArcs.flatMap((s, i) =>
      [5, 10].map((offset) => {
        const p = PENTADECAGON[(3 * i + offset) % 15];
        return { p, at: crossing(s, dir(antipodes[i], p)) };
      }),
    ),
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
// Bisect a pair of rays at J using their equal-radius intersections.
// Equal arcs centred at their tips meet again at the far corner of a rhombus.
const arm = dist(J, O);
function splitAngle(a: Pt, b: Pt, at: number): Step[] {
  const tip: Pt = [a[0] + b[0] - J[0], a[1] + b[1] - J[1]];
  return [
    ...[a, b].map((c) => ({ ...nick(c, tip, at, 0.07), compass: false })),
    line(J, tip, 'guide', at + 0.055, 0.055),
  ];
}
const jp = onCircle(J, arm, dir(J, P0)),
  halfRay = onCircle(J, arm, Math.PI / 2 - 2 * quarter);
const je = onCircle(J, arm, dir(J, E17)),
  perpendicular = onCircle(J, arm, dir(J, E17) + Math.PI / 2);

// P3 and P5 are two sides apart. Swing that chord back from P3 to get
// P1, then use P0P1 as the compass opening for each missing upper vertex.
const first = stepChord(P3, dist(P3, P5));
const side17 = dist(P0, first);
const upper: Pt[] = [P0, first, stepChord(first, side17, -1), P3, stepChord(P3, side17, -1), P5];
while (upper.length < 9) upper.push(stepChord(upper[upper.length - 1], side17, -1));
export const HEPTADECAGON = [...upper, ...upper.slice(1).reverse().map(mirror)];
export const STAR_STEP = 7;
export const STAR17 = circuit(HEPTADECAGON, STAR_STEP);
const onFP0 = arc(cF, rF, 0, -Math.PI, 1.21, 0.1);
const aboutE = arc(E17, rE, 0, -Math.PI, 1.31, 0.14);
const fromP3 = arc(P3, dist(P3, P5), dir(P3, P5) + TAU, dir(P3, first) - NICK, 1.55, 0.115);
const walk = [2, 4, 6, 7, 8].map((i) => {
  const at = 1.68 + Math.max(0, i - 6) * 0.11;
  const sweep = nick(upper[i - 1], upper[i], at, 0.09);
  // The same opening is copied at P3 and P5 as P1 steps to P2.
  sweep.compass = i !== 4 && i !== 6;
  return { sweep, mark: { p: upper[i], at: at + 0.045 } };
});
const drops = upper.slice(1).map((p, i) => line(p, mirror(p), 'guide', i === 2 || i === 4 ? 1.56 : 1.96, 0.1));
const top17: Pt = [500, 500 - R3],
  mid17: Pt = [500, 500 - R3 / 2];
const RICHMOND: Stage = {
  steps: [
    arc(O, R3, 0, -TAU, 0.01, 0.29),
    line([500 - R3, 500], P0, 'guide', 0.3, 0.12),
    line(top17, [500, 500 + R3], 'guide', 0.3, 0.12),
    ...midpointGuides(O, top17, 0.42, 0.13),
    ...midpointGuides(O, mid17, 0.55, 0.13),
    line(J, P0, 'guide', 0.66, 0.08),
    arc(J, arm, dir(J, P0), dir(J, perpendicular), 0.75, 0.12),
    ...splitAngle(O, jp, 0.78),
    ...splitAngle(O, halfRay, 0.89),
    line(J, E17, 'guide', 0.98, 0.05),
    line(J, perpendicular, 'guide', 0.99, 0.05),
    ...splitAngle(je, perpendicular, 1.01),
    line(J, F17, 'guide', 1.07, 0.05),
    ...midpointGuides(F17, P0, 1.12, 0.1),
    onFP0,
    aboutE,
    line(N3, P3, 'guide', 1.45, 0.09),
    line(N5, P5, 'guide', 1.45, 0.09),
    fromP3,
    ...walk.map((w) => w.sweep),
    ...drops,
    poly(STAR17, 'figure', 2.07, 0.38),
    poly(circuit(HEPTADECAGON), 'figure', 2.2, 0.28),
  ],
  marks: [
    { p: P0, at: 0.01, label: 'P₀' },
    { p: J, at: 0.6475, label: 'J', side: [-1, 0] },
    { p: E17, at: 1.03, label: 'E' },
    { p: F17, at: 1.12, label: 'F' },
    { p: K, at: crossing(onFP0, dir(cF, K)), label: 'K', side: [1, 0] },
    { p: N3, at: 1.31, label: 'N₃' },
    { p: N5, at: 1.45, label: 'N₅' },
    { p: P3, at: 1.54, label: 'P₃' },
    { p: P5, at: 1.54, label: 'P₅' },
    { p: first, at: crossing(fromP3, dir(P3, first)) },
    ...walk.map((w) => w.mark),
    ...drops.map((s, i) => ({ p: HEPTADECAGON[16 - i], at: s.at + s.dur })),
  ],
  length: 2.5,
};

// 4. Project the original octagon. A radius-length sweep from every corner
// cuts the rim at ±60°. These are the other two octagons, offset by ±15°.
export const R4 = 424;
const projected = OCTAGON.map((p) => onCircle(O, R4, dir(O, p)));
const outer: Pt[] = Array(24);
const rays = projected.map((p, i) => line(OCTAGON[i], p, 'guide', 0.38 + (i % 4) * 0.03, 0.16));
const sweeps = projected.map((p, i) => {
  const a = dir(p, O);
  const s = arc(p, R4, a - Math.PI / 3 - NICK, a + Math.PI / 3 + NICK, 0.65 + i * 0.145, 0.12);
  outer[3 * i] = p;
  outer[(3 * i + 4) % 24] = stepChord(p, R4);
  outer[(3 * i + 20) % 24] = stepChord(p, R4, -1);
  return s;
});
export const ICOSITETRAGON = outer;
const OUTER_STAGE: Stage = {
  steps: [
    arc(O, R4, -Math.PI / 2, 1.5 * Math.PI, 0.01, 0.36),
    ...rays,
    ...sweeps,
    poly(circuit(outer, 3), 'guide', 1.8, 0.19),
    poly(circuit(outer, 3, 4), 'guide', 1.84, 0.19),
    poly(circuit(outer, 3, 20), 'guide', 1.88, 0.19),
    poly(circuit(outer, 5), 'figure', 2.08, 0.66),
    poly(circuit(outer), 'figure', 2.37, 0.43),
  ],
  marks: [
    ...rays.map((s, i) => ({ p: projected[i], at: s.at + s.dur, label: i === 0 ? 'A' : undefined })),
    ...sweeps.flatMap((s, i) =>
      [4, 20].map((offset) => {
        const p = outer[(3 * i + offset) % 24];
        return { p, at: crossing(s, dir(projected[i], p)), label: i === 0 ? (offset === 4 ? 'B' : 'C') : undefined };
      }),
    ),
  ],
  length: 2.85,
};

export const STAGES: Stage[] = [OCTAGON_STAGE, PENTADECAGON_STAGE, RICHMOND, OUTER_STAGE];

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
