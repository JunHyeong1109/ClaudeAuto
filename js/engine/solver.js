// 사람이 따라올 수 있는 추론만으로 푸는 풀이기.
// D[p][t]는 사람 p가 시각 t에 있을 수 있는 방의 비트 묶음이다.
// 모든 규칙은 불가능한 방만 지우므로, 전부 한 칸으로 줄면 그 답이 유일하다.
export const bits = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
export const single = m => m !== 0 && (m & (m - 1)) === 0;
export const roomOf = m => 31 - Math.clz32(m);
export const copy = D => D.map(row => [...row]);
export const fullDomains = (people, times, rooms) =>
  Array.from({ length: people }, () => Array(times).fill((1 << rooms) - 1));
export const solved = D => D.every(row => row.every(single));
export const broken = D => D.some(row => row.some(m => m === 0));

// reach는 시각별 이동표다. reach[t][r]은 시각 t에 방 r에 있던 사람이 t+1에 있을 수 있는 방의 비트 묶음.
const near = (mask, reach) => { let out = 0; for (let r = 0; r < reach.length; r++) if (mask >> r & 1) out |= reach[r]; return out; };

// 이동 규칙: 한 시각 사이에는 머물거나 문으로 이어진 옆방까지만 간다. D를 직접 고친다.
export function closeMoves(D, reach) {
  for (const row of D) {
    for (let t = 1; t < row.length; t++) row[t] &= near(row[t - 1], reach[t - 1]);
    for (let t = row.length - 2; t >= 0; t--) row[t] &= near(row[t + 1], reach[t]);
  }
  return D;
}

// 단서 하나로 줄어드는 칸을 [p, t, 새 비트 묶음] 목록으로 돌려준다. D는 고치지 않는다.
export function prune(c, D) {
  const out = [];
  const set = (p, t, m) => { const next = D[p][t] & m; if (next !== D[p][t]) out.push([p, t, next]); };
  const bit = 1 << c.r;
  switch (c.k) {
    case 'at': set(c.p, c.t, bit); break;
    case 'went': set(c.p, c.t, bit); set(c.p, c.t + 1, 1 << c.s); break;
    case 'not': set(c.p, c.t, ~bit); break;
    case 'meet': set(c.p, c.t, D[c.q][c.t]); set(c.q, c.t, D[c.p][c.t]); break;
    case 'apart':
      if (single(D[c.q][c.t])) set(c.p, c.t, ~D[c.q][c.t]);
      if (single(D[c.p][c.t])) set(c.q, c.t, ~D[c.p][c.t]);
      break;
    case 'stay': set(c.p, c.t, D[c.p][c.t + 1]); set(c.p, c.t + 1, D[c.p][c.t]); break;
    case 'move':
      if (single(D[c.p][c.t + 1])) set(c.p, c.t, ~D[c.p][c.t + 1]);
      if (single(D[c.p][c.t])) set(c.p, c.t + 1, ~D[c.p][c.t]);
      break;
    case 'alone':
      D.forEach((row, q) => {
        if (q === c.p) return;
        if (single(row[c.t])) set(c.p, c.t, ~row[c.t]);
        if (single(D[c.p][c.t])) set(q, c.t, ~D[c.p][c.t]);
      });
      break;
    case 'count': fit(D.map((row, p) => [p, c.t]), c.n); break;
    case 'visits': fit(D[c.p].map((_, t) => [c.p, t]), c.n); break;
  }
  // 칸들 가운데 정확히 n칸이 방 r이어야 할 때
  function fit(cells, n) {
    const sure = cells.filter(([p, t]) => D[p][t] === bit).length;
    const maybe = cells.filter(([p, t]) => D[p][t] & bit).length;
    if (sure > n || maybe < n) { set(...cells[0], 0); return; }
    if (sure === n) cells.forEach(([p, t]) => { if (D[p][t] !== bit) set(p, t, ~bit); });
    else if (maybe === n) cells.forEach(([p, t]) => { if (D[p][t] & bit) set(p, t, bit); });
  }
  // 같은 칸이 두 번 줄면 합친다.
  const merged = new Map();
  for (const [p, t, m] of out) { const key = p * 32 + t; merged.set(key, [p, t, merged.has(key) ? merged.get(key)[2] & m : m]); }
  return [...merged.values()];
}

export function propagate(D, clues, reach) {
  for (let changed = true; changed;) {
    closeMoves(D, reach);
    if (broken(D)) return D;
    changed = false;
    for (const c of clues) for (const [p, t, m] of prune(c, D)) { D[p][t] &= m; changed = true; }
  }
  return D;
}

// 사람이 떠올리기 쉬운 순서. 작을수록 쉽다.
const EASE = { at: 0, went: 0, stay: 1, meet: 1, not: 2, count: 3, visits: 3, alone: 4, apart: 4, move: 4 };

// 지금 상태에서 가장 쉬운 다음 추론 하나. 남은 추론이 없으면 null.
export function nextStep(D0, clues, reach) {
  const D = closeMoves(copy(D0), reach);
  let best = null;
  clues.forEach((c, i) => {
    const changes = prune(c, D);
    if (!changes.length) return;
    const score = EASE[c.k] * 2 - (changes.some(([, , m]) => single(m)) ? 3 : 0);
    if (!best || score < best.score) best = { index: i, clue: c, changes, score, before: D };
  });
  return best;
}
export function applyStep(D, step, reach) {
  for (const [p, t, m] of step.changes) D[p][t] &= m;
  return closeMoves(D, reach);
}

// 시험용: 이동 규칙과 단서를 정의대로 검사하며 모든 답을 센다(limit까지만).
export function countSolutions(people, times, clues, reach, limit = 2) {
  const paths = [], R = reach[0].length;
  const walk = path => {
    if (path.length === times) { paths.push(path); return; }
    for (let r = 0; r < R; r++)
      if (!path.length || reach[path.length - 1][path[path.length - 1]] >> r & 1) walk([...path, r]);
  };
  walk([]);
  const scope = c => c.k === 'count' || c.k === 'alone' ? people - 1 : Math.max(c.p, c.q ?? 0);
  const S = []; let found = 0;
  const dfs = p => {
    if (found >= limit) return;
    if (p === people) { found++; return; }
    const own = clues.filter(c => scope(c) === p);
    for (const path of paths) { S[p] = path; if (own.every(c => holds(c, S))) dfs(p + 1); }
    S.length = p;
  };
  // 한 사람에게만 걸린 단서와 count 상한으로 먼저 거르면 충분히 빠르다.
  dfs(0);
  return found;
}
// 단서의 뜻 그 자체. 풀이 규칙과 따로 적어 서로를 검사한다.
export function holds(c, S) {
  switch (c.k) {
    case 'at': return S[c.p][c.t] === c.r;
    case 'went': return S[c.p][c.t] === c.r && S[c.p][c.t + 1] === c.s;
    case 'not': return S[c.p][c.t] !== c.r;
    case 'meet': return S[c.p][c.t] === S[c.q][c.t];
    case 'apart': return S[c.p][c.t] !== S[c.q][c.t];
    case 'stay': return S[c.p][c.t] === S[c.p][c.t + 1];
    case 'move': return S[c.p][c.t] !== S[c.p][c.t + 1];
    case 'alone': return S.every((row, q) => q === c.p || row[c.t] !== S[c.p][c.t]);
    case 'count': return S.filter(row => row[c.t] === c.r).length === c.n;
    case 'visits': return S[c.p].filter(r => r === c.r).length === c.n;
  }
  return false;
}
