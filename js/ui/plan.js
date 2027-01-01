// 평면도 그림(SVG)
import { PLACES } from '../data/places.js';
import { hour } from '../data/story.js';
import { personName } from '../engine/text.js';
import { j } from '../engine/josa.js';

const U = 30;
// 방 분위기를 알려 주는 가구 그림. 가운데가 0,0이고 대략 44px 크기.
const GLYPHS = {
  table: '<circle r="13"/><circle cx="-20" r="5"/><circle cx="20" r="5"/><circle cy="-20" r="5"/>',
  stove: '<rect x="-20" y="-13" width="40" height="26" rx="3"/><circle class="cut" cx="-9" r="6"/><circle class="cut" cx="9" r="6"/>',
  crate: '<path d="M-20-2h18v16h-18zM2-2h18v16H2zM-9-20H9v15H-9z"/>',
  plant: '<path d="M-7 6H7L5 18H-5zM0 6C-16 4-18-8-14-14-4-12 0-4 0 6zM0 6C16 4 18-8 14-14 4-12 0-4 0 6zM0-2C-6-10-3-18 0-21 3-18 6-10 0-2z"/>',
  books: '<path d="M-22-14h6v28h-6zM-14-10h5v24h-5zM-7-16h7v30h-7zM2-11h5v25H2zM9-14l6-2 7 28-6 2z"/>',
  counter: '<path d="M-24-4h48v14h-48zM-6-14H8v7H-6z"/>',
  sofa: '<path d="M-22-6q0-8 8-8h28q8 0 8 8v18h-44z"/><path class="cut" d="M-14-3h28v7h-28z"/>',
  bed: '<rect x="-24" y="-13" width="48" height="26" rx="4"/><rect class="cut" x="-20" y="-9" width="11" height="18" rx="3"/>',
  desk: '<path d="M-20-8h40v6h-40zM-18 0h5v14h-5zM5 0h13v14H5zM-3-18l12 7-3 3-12-7z"/>',
  frame: '<path d="M-24-12h20v24h-20zM4-12h20v24H4z"/><path class="cut" d="M-20-8h12v16h-12zM8-8h12v16H8z"/>',
  seats: '<path d="M-26-14h12v10h-12zM-6-14H6v10H-6zM14-14h12v10H14zM-26 4h12v10h-12zM-6 4H6v10H-6zM14 4h12v10H14z"/>',
  stage: '<path d="M-24-20h48q-4 20-14 30 2-18-10-24-12 6-10 24-10-10-14-30zM-24 14h48v5h-48z"/>',
  mirror: '<path d="M0-20a13 15 0 0 1 0 30 13 15 0 0 1 0-30zM-10 13h20v5h-20z"/><ellipse class="cut" cy="-5" rx="8" ry="10"/>',
  gear: '<path d="M-4-20h8l1 6 6 3 5-4 5 6-4 5 1 4 6 2-2 8-6 0-4 5 1 6-8 2-3-5h-5l-4 5-7-3 1-6-4-5-6-1 0-8 6-2 2-4-3-5 5-6 5 3 5-2z"/><circle class="cut" r="7"/>',
  lamp: '<path d="M-7-12H7l3 16h-20zM-12 6h24v6h-24zM-5-19H5l3 5H-8zM14-10l14-5v14l-14-3zM-14-10l-14-5v14l14-3z"/>',
  boat: '<path d="M-24 4h48q-4 13-13 13h-22q-9 0-13-13zM-2-20v21h-17zM2-16v17h14z"/>',
};
const box = ([x, y, w, h]) => ({ x: x * U + 4, y: y * U + 4, w: w * U, h: h * U });

function door(a, b) {
  const x0 = Math.max(a.x, b.x), x1 = Math.min(a.x + a.w, b.x + b.w), y0 = Math.max(a.y, b.y), y1 = Math.min(a.y + a.h, b.y + b.h);
  const upright = x1 - x0 < 1, len = Math.min(26, (upright ? y1 - y0 : x1 - x0) - 8);
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
  return { x, y, upright, len, d: upright ? `M${x} ${y - len / 2}v${len}` : `M${x - len / 2} ${y}h${len}` };
}
const doorOf = (pl, a, b) => door(box(pl.rooms[a].rect), box(pl.rooms[b].rect));
const mid = b => [b.x + b.w / 2, b.y + b.h / 2];

// 방 순서를 따라 문을 지나는 발자국
function trail(pl, path) {
  const pts = [];
  path.forEach((r, i) => {
    if (i && path[i - 1] !== r) { const d = doorOf(pl, path[i - 1], r); pts.push([d.x, d.y]); }
    if (!i || path[i - 1] !== r) pts.push(mid(box(pl.rooms[r].rect)));
  });
  let out = '', side = 1;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i - 1], dx = pts[i][0] - x, dy = pts[i][1] - y, L = Math.hypot(dx, dy) || 1, n = Math.max(1, Math.round(L / 17));
    const deg = Math.atan2(dy, dx) * 180 / Math.PI + 90;
    for (let k = 0; k < n; k++) {
      const f = (k + .5) / n; side = -side;
      out += `<g transform="translate(${(x + dx * f - dy / L * 4 * side).toFixed(1)} ${(y + dy * f + dx / L * 4 * side).toFixed(1)}) rotate(${deg.toFixed(0)}) scale(${.55 * side} .55) translate(-12 -13)"><use href="#foot"/></g>`;
    }
  }
  return `<g class="trail">${out}</g>`;
}

// opt: { t, where[p] = 방 또는 -1, state[r] = ''|'no'|'far'|'yes', act, path, label }
export function plan(pz, opt = {}) {
  const pl = PLACES[pz.place], { where = [], state = [], act, path, t } = opt;
  const boxes = pl.rooms.map(r => box(r.rect));
  const rooms = pl.rooms.map((r, i) => {
    const b = boxes[i], [cx, cy] = mid(b), s = state[i] || '';
    const here = where.flatMap((w, p) => w === i ? [p] : []);
    const gap = Math.min(25, (b.w - 32) / Math.max(1, here.length - 1));
    const tokens = here.map((p, k) => `<g class="tok c${pz.cast[p]}${p === opt.p ? ' me' : ''}" transform="translate(${cx + (k - (here.length - 1) / 2) * gap} ${b.y + b.h - 18})"><circle r="12.500"/><text dy="4.500">${personName(pz, p)[0]}</text></g>`).join('');
    const say = { no: ', 없었음으로 표시', far: ', 갈 수 없음', yes: ', 여기로 표시' }[s] || '';
    const who = here.length ? `, ${here.map(p => personName(pz, p)).join(' ')} 있음` : '';
    return `<g class="room ${s}" ${act ? `data-act="room" data-r="${i}" data-k="room${i}" role="button" tabindex="0" aria-label="${r.name}${say}${who}"` : ''}>
      <rect class="floor" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}"/>
      <g class="glyph" transform="translate(${cx} ${cy + 1})">${GLYPHS[r.glyph]}</g>
      ${s === 'far' ? `<rect class="veil" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="url(#hatch)"/>` : ''}
      ${s === 'no' ? `<path class="cross" d="M${cx - 17} ${cy - 15}l34 34m0-34l-34 34"/>` : ''}
      <text class="rn" x="${b.x + 8}" y="${b.y + 19}">${r.name}</text>${i === pz.scene.r ? `<g class="spot${t === pz.scene.t ? ' now' : ''}" transform="translate(${b.x + b.w - 15} ${b.y + 15})"><path d="M0-9L9 0 0 9-9 0z"/><text dy="4">!</text></g>` : ''}
      ${tokens}</g>`;
  }).join('');
  const doors = pl.doors.map(([a, b]) => doorOf(pl, a, b));
  const shut = pz.lock && t >= pz.lock.t ? pz.lock.d : -1;
  return `<svg class="plan" viewBox="0 0 368 248" ${act ? `role="group"` : 'role="img"'} aria-label="${pl.name} 평면도${t === undefined ? '' : ', ' + hour(t)}">
    <defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v7" class="hatchline"/></pattern></defs>
    ${rooms}<path class="wall" d="${boxes.map(b => `M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}z`).join('')}"/>
    ${opt.aim >= 0 ? `<rect class="aimbox" x="${boxes[opt.aim].x + 5}" y="${boxes[opt.aim].y + 5}" width="${boxes[opt.aim].w - 10}" height="${boxes[opt.aim].h - 10}"/>` : ''}
    <path class="door" d="${doors.filter((_, i) => i !== shut).map(d => d.d).join('')}"/>${pz.lock ? lockMark(doors[pz.lock.d], shut >= 0) : ''}${path ? trail(pl, path) : ''}</svg>`;
}
// 잠기는 문의 자물쇠. 말이나 방 이름을 가리지 않게 문 끝에 붙인다.
export const padlock = shut => `<g class="lock${shut ? ' shut' : ''}"><circle r="9"/><path d="M-4-1h8v6h-8z"/><path class="bow" d="${shut ? 'M-2.500-1v-2a2.500 2.500 0 0 1 5 0v2' : 'M2.500-1v-2.500a2.500 2.500 0 0 1 5 0v1'}"/></g>`;
function lockMark({ x, y, upright, len, d }, shut) {
  const off = len / 2 + 9;
  return `${shut ? `<path class="bar" d="${d}"/>` : ''}<g transform="translate(${upright ? `${x} ${y + off}` : `${x + off} ${y}`})">${padlock(shut)}</g>`;
}
// 동선표 칸에 넣는 작은 평면도. 아직 가능한 방만 칠하고, 하나도 좁히지 못한 칸은 흐리게 둔다.
export const mini = (pl, mask) => `<svg class="mini${mask === (1 << pl.rooms.length) - 1 ? ' all' : ''}" viewBox="-.2 -.2 12.4 8.4" aria-hidden="true">${pl.rooms.map(({ rect: [x, y, w, h] }, r) => `<rect${mask >> r & 1 ? ' class="can"' : ''} x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</svg>`;
export const doorsText = pl => pl.rooms.map((r, i) => `${j(r.name, '은')} ${pl.doors.filter(d => d.includes(i)).map(d => pl.rooms[d[0] === i ? d[1] : d[0]].name).join(', ')}`).join('. ');
