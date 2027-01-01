import { makeRng } from './rng.js';
import { PLACES, reachTable, reachOf } from '../data/places.js';
import { PEOPLE, ITEMS, LEVELS } from '../data/story.js';
import { fullDomains, propagate, closeMoves, copy, solved, holds, nextStep, applyStep, single, bits, prune } from './solver.js';

const WEIGHT = { at: 2, went: 3, not: 1, meet: 4, apart: 1.5, stay: 3, move: 1.5, alone: 2, count: 3.5, visits: 3 };

// 사건 이름(id)만으로 언제나 같은 사건을 만든다.
// id 형식: d-2026-12-29-easy(오늘의 사건) 또는 f-abc123-hard(자유 사건).
// 자유 사건은 뒤에 -lock을 붙이면 중간에 문 하나가 잠긴다.
export const ID_PATTERN = /^(?:d-\d{4}-\d{2}-\d{2}-(easy|mid|hard)|f-[a-z0-9]{1,12}-(easy|mid|hard)(-lock)?)$/;

export function generate(id) {
  const match = ID_PATTERN.exec(id);
  if (!match) throw new Error('사건 이름을 알 수 없습니다');
  return build(id, match[1] ?? match[2], match[3] ? { lock: true } : {});
}

// want로 조건을 정할 수 있다: { place, cast, item, culprit(cast 안의 순번), room(사라진 방), lock(true면 아무 문이나, 또는 { d, t }) }.
// 이야기 사건을 만들 때 쓴다(tools/freeze-cases.mjs). 조건이 없으면 모두 난수로 정한다.
export function build(id, lv, want = {}) {
  const { gen, tries: goal } = LEVELS[lv];
  const rng = makeRng(`${gen}:${id}`);
  let best = null;
  // 여러 벌을 만들어 단서가 적으면서 범인이 늦게 드러나는 사건을 고른다.
  for (let made = 0, tries = 0; made < goal && tries < 200; tries++) {
    const p = attempt(rng, lv, want);
    if (!p) continue;
    made++;
    const { reveal, steps } = measure(p);
    const score = reveal * 6 - p.clues.length;
    if (!best || score > best.score) best = { score, p, steps };
  }
  if (!best) throw new Error('사건을 만들지 못했습니다');
  return { v: gen, id, lv, steps: best.steps, ...best.p };
}

const isDirect = c => c.k === 'at' || c.k === 'went';

function attempt(rng, lv, want) {
  const L = LEVELS[lv];
  const place = want.place ?? rng.pick(L.places);
  const R = PLACES[place].rooms.length;
  // 잠기기 전과 잠긴 뒤에 적어도 한 번씩은 움직일 틈이 있어야 한다.
  const lock = want.lock === true ? { d: rng.int(PLACES[place].doors.length), t: 1 + rng.int(L.times - 2) } : want.lock;
  const reach = reachTable(PLACES[place], L.times, lock);
  const cast = want.cast ?? rng.shuffle(PEOPLE.map((_, i) => i)).slice(0, L.people);
  const sol = cast.map(() => {
    const path = [rng.int(R)];
    while (path.length < L.times) {
      const here = path[path.length - 1];
      const ways = [...Array(R).keys()].filter(r => r !== here && reach[path.length - 1][here] >> r & 1);
      path.push(!ways.length || rng.next() < 0.28 ? here : rng.pick(ways));
    }
    return path;
  });
  // 혼자 있던 순간을 사건의 순간으로 삼는다. 첫 시각은 피한다.
  const scenes = [];
  sol.forEach((path, p) => path.forEach((r, t) => {
    if (p !== (want.culprit ?? p) || r !== (want.room ?? r)) return;
    if (t > 0 && holds({ k: 'alone', p, t }, sol)) scenes.push({ p, r, t });
  }));
  if (!scenes.length) return null;
  const { p: culprit, r, t } = rng.pick(scenes);
  const scene = { r, t };
  // 사건의 전제: 그 시각 그 방에는 한 사람만 있었다. 늘 첫 단서로 준다.
  const clues = [{ k: 'count', r, t, n: 1 }];
  const pool = rng.shuffle(cluePool(sol, R, L.times)
    .filter(c => !(c.k === 'at' && c.t === scene.t) && !(c.k === 'went' && (c.t === scene.t || c.t + 1 === scene.t)) && !(c.k === 'count' && c.r === r && c.t === t)))
    .map(c => ({ c, key: -Math.log(1 - rng.next()) / WEIGHT[c.k] }))
    .sort((a, b) => a.key - b.key).map(x => x.c);

  const D = propagate(fullDomains(cast.length, L.times, R), clues, reach);
  const left = d => d.reduce((n, row) => n + row.reduce((m, x) => m + Math.log2(bits(x) || 1), 0), 0);
  let direct = 0;
  let rest = pool;
  // 뽑힌 후보 가운데 남은 가능성을 가장 많이 줄이는 단서를 더한다. 그래야 단서 수가 적다.
  while (!solved(D)) {
    rest = rest.filter(c => (!isDirect(c) || direct < L.direct) && !clues.includes(c));
    let top = null;
    const now = left(D);
    for (const c of rest.slice(0, L.sample)) {
      if (!prune(c, D).length) continue; // 지금 줄이는 칸이 없으면 이어지는 추론도 없다
      const after = left(propagate(copy(D), [...clues, c], reach));
      if (!top || after < top.after) top = { c, after };
    }
    if (!rest.length) return null;
    if (!top || top.after >= now) { rest = rest.slice(L.sample); continue; }
    clues.push(top.c);
    if (isDirect(top.c)) direct++;
    propagate(D, clues, reach);
  }
  if (!solved(D)) return null;
  // 없어도 풀리는 단서를 지운다. 바로 알려 주는 단서부터 지워 본다.
  const order = clues.slice(1).sort((a, b) => WEIGHT[a.k] - WEIGHT[b.k]);
  for (const c of order) {
    const rest = clues.filter(x => x !== c);
    if (solved(propagate(fullDomains(cast.length, L.times, R), rest, reach))) clues.splice(clues.indexOf(c), 1);
  }
  // 문이 잠긴다는 사실을 쓰지 않아도 풀리면 잠기는 문을 둔 뜻이 없다.
  if (lock && solved(propagate(fullDomains(cast.length, L.times, R), clues, reachTable(PLACES[place], L.times)))) return null;
  const tail = rng.shuffle(clues.slice(1));
  return { place, cast, item: want.item ?? rng.int(ITEMS.length), sol, scene, culprit, ...(lock && { lock }), clues: [clues[0], ...tail] };
}

function cluePool(sol, R, T) {
  const out = [], P = sol.length;
  for (let t = 0; t < T; t++) {
    for (let p = 0; p < P; p++) {
      out.push({ k: 'at', p, t, r: sol[p][t] });
      for (let r = 0; r < R; r++) out.push({ k: 'not', p, t, r });
      out.push({ k: 'alone', p, t });
      if (t < T - 1) out.push({ k: 'stay', p, t }, { k: 'move', p, t });
      if (t < T - 1 && sol[p][t] !== sol[p][t + 1]) out.push({ k: 'went', p, t, r: sol[p][t], s: sol[p][t + 1] });
      for (let q = p + 1; q < P; q++) out.push({ k: 'meet', p, q, t }, { k: 'apart', p, q, t });
    }
    for (let r = 0; r < R; r++) out.push({ k: 'count', r, t, n: sol.filter(s => s[t] === r).length });
  }
  for (let p = 0; p < P; p++) for (let r = 0; r < R; r++)
    out.push({ k: 'visits', p, r, n: sol[p].filter(x => x === r).length });
  return out.filter(c => holds(c, sol));
}

// 힌트를 처음부터 끝까지 따라갈 때의 걸음 수와, 범인이 드러나는 시점(0~1).
export function measure(p) {
  const reach = reachOf(p);
  let D = closeMoves(fullDomains(p.sol.length, p.sol[0].length, PLACES[p.place].rooms.length), reach);
  let steps = 0, reveal = 0;
  for (let step; (step = nextStep(D, p.clues, reach)) && steps < 500;) {
    steps++;
    D = applyStep(D, step, reach);
    if (!reveal && single(D[p.culprit][p.scene.t])) reveal = steps;
  }
  return { steps, reveal: steps ? reveal / steps : 0, done: solved(D) };
}
