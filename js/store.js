// 저장소. 브라우저 저장이 막혀도 메모리로 계속 작동한다.
import { validPuzzle } from './engine/validate.js';
import { ID_PATTERN } from './engine/generator.js';
import { TUTORIAL, TUTORIAL_ID } from './data/tutorial.js';
import { storyOf } from './village.js';

export const KEY = 'baljaguk';
export const SCHEMA = 1;
const empty = () => ({ schema: SCHEMA, cases: {}, last: null, seenGuide: false, cells: 'map', rule: 'plain' });

// 옛 형식을 새 형식으로 바꾸는 함수들. MIGRATIONS[n]은 n판을 n+1판으로 바꾼다.
const MIGRATIONS = {};

export const knownId = id => id === TUTORIAL_ID || !!storyOf(id) || ID_PATTERN.test(id);
// 기록과 별은 연습 사건을 빼고 센다.
export const solvedCases = cases => Object.entries(cases).filter(([id, c]) => id !== TUTORIAL_ID && c.solvedAt);
const int = (v, lo, hi, or) => Number.isInteger(v) && v >= lo && v <= hi ? v : or;
export function normalize(raw) {
  if (!raw || typeof raw !== 'object' || !Number.isInteger(raw.schema) || raw.schema > SCHEMA || raw.schema < 1) return null;
  let d = raw;
  while (d.schema < SCHEMA) d = { ...MIGRATIONS[d.schema](d), schema: d.schema + 1 };
  const out = empty();
  out.seenGuide = !!d.seenGuide;
  out.cells = d.cells === 'count' ? 'count' : 'map'; // 동선표 칸에 보일 것. 0.3.0에서 더했고 없으면 작은 평면도
  out.rule = d.rule === 'lock' ? 'lock' : 'plain'; // 새 사건에 쓸 규칙. 0.5.0에서 더했고 없으면 기본
  for (const [id, c] of Object.entries(d.cases || {})) {
    if (!knownId(id) || !c || c.puzzle?.id !== id || !validPuzzle(c.puzzle)) continue;
    // 연습 사건의 내용이 바뀌었으면 옛 연습은 안내와 맞지 않으므로 새로 시작하게 한다.
    if (id === TUTORIAL_ID && JSON.stringify(c.puzzle) !== JSON.stringify(TUTORIAL)) continue;
    const pz = c.puzzle, T = pz.sol[0].length, R = 16;
    out.cases[id] = {
      puzzle: pz,
      marks: pz.sol.map((_, p) => Array.from({ length: T }, (_, t) => {
        const m = c.marks?.[p]?.[t];
        return { v: int(m?.v, -1, R, -1), x: int(m?.x, 0, 65535, 0) };
      })),
      struck: (Array.isArray(c.struck) ? c.struck : []).filter(i => Number.isInteger(i) && i >= 0 && i < pz.clues.length),
      hints: int(c.hints, 0, 1e6, 0), misses: int(c.misses, 0, 1e6, 0),
      startedAt: int(c.startedAt, 0, 1e14, 0), solvedAt: int(c.solvedAt, 0, 1e14, 0), stars: int(c.stars, 0, 3, 0),
    };
  }
  out.last = out.cases[d.last] ? d.last : null;
  return out;
}

export let data = empty();
export let durable = true;
// 읽을 수 없는 저장 내용은 덮어쓰기 전에 따로 보관한다.
export function load() {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch { durable = false; return; }
  if (!text) return;
  let good = null;
  try { good = normalize(JSON.parse(text)); } catch { /* 아래에서 보관 */ }
  if (good) data = good;
  else try { localStorage.setItem(`${KEY}:backup`, text); } catch { durable = false; }
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); durable = true; } catch { durable = false; }
}
export const exportText = () => JSON.stringify(data);
// 가져온 기록을 합친다. 같은 사건은 별이 많은 쪽, 같으면 지금 것을 남긴다.
export function importText(text) {
  let inc = null;
  try { inc = normalize(JSON.parse(text)); } catch { return -1; }
  if (!inc) return -1;
  let n = 0;
  for (const [id, c] of Object.entries(inc.cases)) {
    const cur = data.cases[id];
    if (!cur || c.stars > cur.stars) { data.cases[id] = c; n++; }
  }
  save();
  return n;
}
export function restore(raw) { const d = normalize(raw); if (d) data = d; }

export function openCase(puzzle) {
  const id = puzzle.id;
  data.cases[id] ??= {
    puzzle, marks: puzzle.sol.map(s => s.map(() => ({ v: -1, x: 0 }))),
    struck: [], hints: 0, misses: 0, startedAt: Date.now(), solvedAt: 0, stars: 0,
  };
  data.last = id;
  save();
  return data.cases[id];
}

export function dropCase(id) { delete data.cases[id]; if (data.last === id) data.last = null; save(); }

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// 그날의 사건을 그날 푼 날만 이어서 센다. 오늘 아직 안 풀었으면 어제부터 센다.
export function streak(cases, today = new Date()) {
  const days = new Set(Object.entries(cases)
    .filter(([id, c]) => id.startsWith('d-') && c.solvedAt && dayKey(new Date(c.solvedAt)) === id.slice(2, 12))
    .map(([id]) => id.slice(2, 12)));
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
