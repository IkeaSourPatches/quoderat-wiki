import assert from 'node:assert/strict';
import * as pool from '../src/gacha/pool.ts';
import { seeded } from './seeded.mjs';
import * as g from '../src/gacha/construction.ts';
import * as plan from '../src/gacha/revealPlan.ts';
import { createRevealEngine } from '../src/gacha/revealCanvas.ts';

// The summon reveal: exact geometry, an honest telegraph, and a canvas that starts and stops cleanly.

// 1. Every construction is the real one.
const near = (a, b, what, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${what}: ${a} vs ${b}`);
const d = g.dist;
// A corner has to be located by the pencil before the finished pattern can use it.
// Sample the actual eased position, excluding polygon strokes and outlines.
function reaches(step, mark) {
  const t = (mark.at - step.at) / step.dur;
  if (step.role !== 'guide' || t < -1e-9 || t > 1 + 1e-9) return false;
  const u = t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
  if (step.kind === 'arc') return d(mark.p, g.onCircle(step.c, step.r, step.a0 + (step.a1 - step.a0) * u)) < 1e-7;
  if (step.kind === 'line')
    return (
      d(
        mark.p,
        step.a.map((x, i) => x + (step.b[i] - x) * u),
      ) < 1e-7
    );
  return false;
}
// Each inner pattern covers every vertex exactly once, sometimes in disjoint paths.
const figures = [
  { n: 8, vertices: g.OCTAGON, radius: g.R1, stride: 2, paths: 2 },
  { n: 15, vertices: g.PENTADECAGON, radius: g.R2, stride: 6, paths: 3 },
  { n: 17, vertices: g.HEPTADECAGON, radius: g.R3, stride: 7, paths: 1 },
  { n: 24, vertices: g.ICOSITETRAGON, radius: g.R4, stride: 5, paths: 1 },
];
assert.equal(g.STAGES.length, figures.length);
assert.equal(g.FIGURES.length, figures.length);
figures.forEach(({ n, vertices, radius, stride, paths }, i) => {
  const stage = g.STAGES[i],
    { polys, circles } = g.FIGURES[i];
  assert.equal(vertices.length, n);
  const start = Math.min(...stage.steps.filter((s) => s.role === 'figure').map((s) => s.at));
  for (const mark of stage.marks) {
    assert.ok(mark.at <= start, `${n}-gon marks precede the finished figure`);
    assert.ok(
      stage.steps.some((s) => reaches(s, mark)),
      `${n}-gon mark at ${mark.at} must coincide with a guide stroke`,
    );
  }
  const chord = (step) => 2 * radius * Math.sin((step * Math.PI) / n);
  vertices.forEach((p, j) => {
    near(d(g.O, p), radius, `${n}-gon circumradius`);
    near(d(p, vertices[(j + 1) % n]), chord(1), `${n}-gon side`);
    assert.equal(stage.marks.filter((m) => d(m.p, p) < 1e-9).length, 1, `${n}-gon vertex ${j} marked once`);
    assert.ok(
      vertices.slice(0, j).every((q) => d(p, q) > 1e-9),
      `${n} distinct vertices`,
    );
  });
  const drawn = stage.steps.filter((s) => s.kind === 'poly' && s.role === 'figure').map((s) => s.pts);
  assert.deepEqual(drawn, polys, `${n}-gon canvas and halo use the same paths`);
  assert.deepEqual(circles, [[g.O, radius]], `${n}-gon halo circumcircle`);
  assert.deepEqual(polys.at(-1), [...vertices, vertices[0]], `${n}-gon perimeter closes`);
  const inner = polys.slice(0, -1);
  assert.equal(inner.length, paths);
  const visits = new Set();
  for (const path of inner) {
    assert.equal(path.length, n / paths + 1);
    near(d(path[0], path.at(-1)), 0, `${n}-point pattern closes`);
    path.slice(0, -1).forEach((p, j) => {
      near(d(p, path[j + 1]), chord(stride), `${n}-point chord spans ${stride} sides`);
      const index = vertices.findIndex((v) => d(v, p) < 1e-9);
      assert.ok(index >= 0, `pattern lies on the ${n}-gon`);
      visits.add(index);
    });
  }
  assert.equal(visits.size, n, `pattern visits all ${n} vertices once`);
});
const x = g.STAGES[0].marks.find((m) => m.label === 'X').p;
near(d(x, g.OCTAGON[0]), g.R1, 'X lies on the arc about A');
near(d(x, g.OCTAGON[2]), g.R1, 'X lies on the arc about C');
near(d(g.O, x), g.R1 + d(g.OCTAGON[1], x), 'the bisector OX passes through B');
near(d(g.M, g.P), d(g.M, g.N), 'N lies on the arc about M through P');
const rim = g.PENTADECAGON;
near(d(g.P, g.N), d(rim[0], rim[3]), 'PN gives the inscribed pentagon side');
const triangles = g.STAGES[1].steps.filter((s) => s.kind === 'poly' && s.role === 'guide' && s.pts.length === 4);
assert.equal(triangles.length, 5);
triangles.forEach(({ pts }, i) => {
  for (let j = 0; j < 3; j++) {
    near(d(pts[j], rim[(3 * i + 5 * j) % 15]), 0, 'triangle vertex lies on the 15-gon');
    near(d(pts[j], pts[j + 1]), Math.sqrt(3) * g.R2, 'equilateral triangle side');
  }
});
near(g.N3[0] - 500, g.R3 * Math.cos((6 * Math.PI) / 17), 'Richmond N3 under P3');
near(g.N5[0] - 500, g.R3 * Math.cos((10 * Math.PI) / 17), 'Richmond N5 under P5');
near(d(g.P3, g.HEPTADECAGON[3]), 0, 'Richmond finds P3');
near(d(g.P5, g.HEPTADECAGON[5]), 0, 'Richmond finds P5');
near(d(g.E17, g.N3), d(g.E17, g.K), 'N3 on the circle about E through K');
near(d(g.E17, g.N5), d(g.E17, g.K), 'N5 on the same circle');
near(d([(g.F17[0] + g.P0[0]) / 2, 500], g.K), (g.P0[0] - g.F17[0]) / 2, 'K on the circle on FP0');
near(g.K[0], 500, 'K on OB');
const octagons = g.STAGES[3].steps.filter((s) => s.kind === 'poly' && s.role === 'guide');
assert.equal(octagons.length, 3);
const outerVertices = octagons.flatMap(({ pts }) => {
  assert.equal(pts.length, 9);
  near(d(pts[0], pts[8]), 0, 'outer octagon closes');
  for (let i = 0; i < 8; i++) near(d(pts[i], pts[i + 1]), 2 * g.R4 * Math.sin(Math.PI / 8), 'outer octagon side');
  return pts.slice(0, 8);
});
for (const v of g.ICOSITETRAGON)
  assert.equal(outerVertices.filter((p) => d(p, v) < 1e-9).length, 1, 'three octagons partition the 24-gon');
for (const { pts } of octagons.slice(1)) {
  near(d(pts[0], g.ICOSITETRAGON[0]), g.R4, 'north sweep locates the rotated octagon');
  near(d(pts[4], g.ICOSITETRAGON[12]), g.R4, 'south sweep locates the opposite vertex');
}
// Everything stays inside the 1000 × 1000 figure box.
const inside = ([x, y], m = 0) => x >= -m && x <= 1000 + m && y >= -m && y <= 1000 + m;
for (const stage of g.STAGES) {
  for (const mark of stage.marks) assert.ok(inside(mark.p), 'mark inside the box');
  for (const s of stage.steps) {
    if (s.kind === 'line') assert.ok(inside(s.a) && inside(s.b), 'line inside the box');
    if (s.kind === 'poly')
      assert.ok(
        s.pts.every((p) => inside(p)),
        'polyline inside the box',
      );
    if (s.kind === 'arc')
      for (let i = 0; i <= 64; i++)
        assert.ok(inside(g.onCircle(s.c, s.r, s.a0 + ((s.a1 - s.a0) * i) / 64), 1e-9), 'arc inside the box');
  }
}
for (let s = 0; s < 4; s++)
  for (const path of g.figurePaths(s)) assert.ok(!/NaN|undefined/.test(path), 'figure path is valid');
console.log('Verified the 8-, 15-, 17- and 24-gons, interior patterns, halos and figure bounds.');

// 2. Timing: every stroke inside its stage, stages in order, and the longest build under ten seconds.
const budget = { 1: 3.2, 2: 5.2, 3: 7.2, 4: 9.4 };
// Preserve the original playback cadence, including acceleration of the earlier stages.
const lengths = [2.05, 2.1, 2.5, 2.85];
const speeds = { 1: [1.1], 2: [1.25, 1.05], 3: [1.45, 1.3, 1.05], 4: [1.7, 1.55, 1.3, 1] };
for (const n of [1, 2, 3, 4]) {
  const s = g.schedule(n);
  assert.equal(s.stages.length, n);
  s.stages.forEach((st, i) => {
    near(st.t0, i ? s.stages[i - 1].t1 + 0.24 : 0, 'stage starts on time');
    near(st.t1 - st.t0, lengths[i] / speeds[n][i], 'original stage duration');
  });
  near(s.close - s.stages.at(-1).t1, 0.24, 'pause before Q.E.D.');
  near(s.collapse - s.close, 0.5, 'Q.E.D. duration');
  near(s.burst - s.collapse, 0.36, 'collapse duration');
  const sweeps = s.steps.filter((step) => step.kind === 'arc' && step.compass);
  assert.equal(new Set(sweeps.map((step) => step.stage)).size, n, 'each stage uses the compass');
  for (let i = 1; i < sweeps.length; i++)
    assert.ok(sweeps[i].t0 >= sweeps[i - 1].t1 - 1e-9, 'one compass sweep at a time, in playback order');
  for (const step of s.steps)
    assert.ok(
      step.t0 >= s.stages[step.stage].t0 - 1e-9 && step.t1 <= s.stages[step.stage].t1 + 1e-9 && step.t1 > step.t0,
      'stroke inside its stage',
    );
  for (const mark of s.marks)
    assert.ok(
      mark.t >= s.stages[mark.stage].t0 - 1e-9 && mark.t <= s.stages[mark.stage].t1 + 1e-9,
      'mark inside its stage',
    );
  assert.ok(
    s.close > s.stages[n - 1].t1 && s.collapse > s.close && s.burst > s.collapse,
    'close, collapse, burst in order',
  );
  assert.ok(s.burst <= budget[n], `${n} stages burst by ${budget[n]}s (got ${s.burst.toFixed(2)})`);
}
assert.throws(() => g.schedule(5));

// 3. The telegraph is honest: how far the figure goes is decided by the best reward and nothing else.
const { gradeOf, revealPlan, stagesFor, PIGMENTS, stageInk } = plan;
assert.deepEqual([0, 1, 2, 3, 4].map(stagesFor), [1, 1, 2, 3, 4]);
assert.deepEqual([0, 1, 2, 3].map(stageInk), [PIGMENTS[0], PIGMENTS[2], PIGMENTS[3], PIGMENTS[4]]);
assert.throws(() => revealPlan([]));
const rng = seeded(1796);
let state = pool.emptyPity(),
  seen = new Set(),
  copies = {};
for (let batch = 0; batch < 4000; batch++) {
  const draw = pool.pullMixed(batch % 3 ? 10 : 1, rng, pool.HOLDERS, state);
  state = draw.state;
  const items = draw.rewards.map((r) =>
    r.kind === 'holder' ? { ...r, copies: (copies[r.rating.slug] = (copies[r.rating.slug] || 0) + 1) } : r,
  );
  const p = revealPlan(items),
    grades = items.map(gradeOf);
  assert.deepEqual(p.grades, grades);
  assert.equal(p.top, Math.max(...grades));
  assert.equal(p.stages, stagesFor(p.top));
  if (items.some((r) => r.kind === 'holder' && r.rating.stars === 5))
    assert.equal(p.stages, 4, 'a 5★ always reaches the 24-gon');
  if (items.length === 10) assert.ok(p.stages >= 2, 'a ten-pull always has S+, so it always opens past the octagon');
  items.forEach((r, i) =>
    assert.equal(
      p.held[i],
      grades[i] >= 3 || (r.kind === 'holder' && r.copies === 1),
      'held means SS, 4★, 5★ or a new holder',
    ),
  );
  assert.deepEqual(
    [...p.splashOrder].sort((a, b) => a - b),
    p.held.flatMap((h, i) => (h ? [i] : [])),
    'every held card gets exactly one splash',
  );
  p.splashOrder
    .slice(1)
    .forEach((i, n) => assert.ok(grades[i] >= grades[p.splashOrder[n]], 'splashes build up to the best'));
  seen.add(p.stages);
}
assert.deepEqual([...seen].sort(), [1, 2, 3, 4], 'the sample reaches every stage');
console.log(
  'Verified the telegraph on 4,000 seeded batches: stages follow the best reward, every held card gets one splash, best last.',
);

// 4. The canvas: cues in order, fast-forward and skip, and no frames once hidden or destroyed.
let clock = 0,
  nextFrame = 0;
const frames = new Map();
globalThis.requestAnimationFrame = (fn) => {
  frames.set(++nextFrame, fn);
  return nextFrame;
};
globalThis.cancelAnimationFrame = (id) => frames.delete(id);
const tick = (ms = 16) => {
  clock += ms;
  const due = [...frames.values()];
  frames.clear();
  due.forEach((fn) => fn(clock));
};
const gradient = { addColorStop() {} };
const ctx = new Proxy(
  {},
  {
    get: (_, key) => (key === 'createRadialGradient' || key === 'createLinearGradient' ? () => gradient : () => {}),
    set: () => true,
  },
);
const canvas = { width: 0, height: 0, getContext: () => ctx };
const run = (stages, act) => {
  const events = [];
  const e = createRevealEngine(canvas, {
    stages,
    inks: Array.from({ length: stages }, (_, s) => stageInk(s)),
    closeInk: PIGMENTS[4],
    burstInks: PIGMENTS,
    top: stages,
    onEvent: (ev) => events.push(ev.type === 'stage' ? `stage${ev.stage}` : ev.type),
  });
  e.resize(1200, 800, 2);
  assert.equal(canvas.width, 2400);
  assert.equal(canvas.height, 1600);
  e.start();
  act(e, events);
  e.destroy();
  assert.equal(frames.size, 0, 'a destroyed reveal schedules nothing');
  tick();
  return events;
};
const full = run(4, () => {
  for (let i = 0; i < 700; i++) tick();
});
assert.deepEqual(full, ['stage0', 'stage1', 'stage2', 'stage3', 'close', 'burst'], 'a full 5★ build in order');
const forwarded = run(3, (e) => {
  tick();
  tick();
  e.fastForward();
  for (let i = 0; i < 10; i++) tick();
  e.fastForward();
  for (let i = 0; i < 40; i++) tick();
});
assert.deepEqual(
  forwarded,
  ['stage0', 'stage1', 'stage2', 'close', 'burst'],
  'fast-forward still passes every cue once, then bursts',
);
const skipped = run(2, (e) => {
  tick();
  e.finish();
  for (let i = 0; i < 400; i++) tick();
});
assert.deepEqual(skipped, ['stage0'], 'skip leaves without a burst');
run(1, (e) => {
  tick();
  e.setVisible(false);
  assert.equal(frames.size, 0, 'a hidden reveal stops drawing');
  e.setVisible(true);
  assert.equal(frames.size, 1, 'and resumes once');
  e.setVisible(true);
  assert.equal(frames.size, 1, 'without doubling its loop');
});
console.log('Verified reveal cues, fast-forward, skip, visibility and cleanup.');
