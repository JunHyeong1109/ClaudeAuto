// 마을 지도, 이야기 목록, 인물 수첩
import { CHAPTERS } from '../data/chapters.js';
import { PLACES } from '../data/places.js';
import { PEOPLE } from '../data/story.js';
import { caseTitle, endingText } from '../engine/text.js';
import { unlocked, nextStory, chapterDone, notebook } from '../village.js';
import { starMarks, face } from './bits.js';

// 건물 그림은 바닥 가운데가 0,0. 창문(win)은 그곳의 이야기를 풀면 불이 켜진다.
const SITES = {
  teahouse: [62, 92, '<path class="wallb" d="M-24-24h48V0h-48z"/><path class="roof" d="M-30-22L-18-40h36l12 18z"/><path class="win" d="M-17-17h11v10h-11zM6-17h11v10H6z"/>'],
  postoffice: [168, 66, '<path class="wallb" d="M-22-26h44V0h-44z"/><path class="roof" d="M-27-24L0-44l27 20z"/><path class="win" d="M-15-19h30v9h-30z"/>'],
  library: [214, 148, '<path class="wallb" d="M-30-22h60V0h-60z"/><path class="roof" d="M-34-28h68v7h-68zM-18-36h36v8h-36z"/><path class="win" d="M-24-16h8v12h-8zM-10-16h8v12h-8zM4-16h8v12H4zM18-16h8v12h-8z"/>'],
  inn: [80, 224, '<path class="wallb" d="M-26-34h52V0h-52z"/><path class="roof" d="M-32-32L-20-50h40l12 18z"/><path class="win" d="M-18-28h10v9h-10zM8-28h10v9H8zM-18-13h10v9h-10z"/>'],
  theater: [190, 238, '<path class="wallb" d="M-26-24h52V0h-52z"/><path class="roof" d="M-30-22q30-34 60 0z"/><path class="win" d="M-8-16H8V0H-8z"/>'],
  lighthouse: [318, 128, '<path class="rock" d="M-34 6q6-14 20-12 14-8 26 2 14 0 20 10z"/><path class="wallb" d="M-9-50H9L13-2h-26z"/><path class="roof" d="M-11-62L0-74l11 12zM-12-34h24l1 10h-26z"/><path class="win" d="M-9-62H9v11H-9z"/>'],
};
function map(ch, cases) {
  const now = nextStory(cases)?.id, lit = cases['s-1-5']?.solvedAt;
  const sites = Object.entries(SITES).map(([key, [x, y, art]]) => {
    const s = ch.cases.find(c => c.spec.place === key), c = s && cases[s.id], open = s && unlocked(cases, s.id);
    const state = c?.solvedAt ? 'done' : s && s.id === now ? 'now' : '';
    const say = `${PLACES[key].name}${s ? `, ${s.when}, ${c?.solvedAt ? '해결함' : open ? '지금 풀 이야기' : '아직 열리지 않음'}` : ''}`;
    const mark = state === 'now' ? '<g class="spot now" transform="translate(24 -50) scale(1.35)"><path d="M0-9L9 0 0 9-9 0z"/><text dy="4">!</text></g>' : '';
    const body = `<rect class="hit" x="-46" y="-64" width="92" height="88" rx="8"/>${art}<text class="site" y="19">${PLACES[key].name}</text>${mark}`;
    return `<g transform="translate(${x} ${y})" class="${state}">${open ? `<a href="#case-${s.id}" data-k="site${key}" aria-label="${say}">${body}</a>` : body}</g>`;
  }).join('');
  return `<svg class="town" viewBox="0 0 368 268" role="group" aria-label="물안개 마을 지도">
    <path class="water" d="M368 0H282q-22 40-6 78 8 24-14 34-62 10-116-2Q74 100 0 128v44q76-26 142-14 74 12 122 6 34 14 26 48-8 30 14 56h64z"/>
    <path class="road" d="M62 104Q100 92 168 80M104 100q8 40-2 70T80 214M96 232q44 14 94 8M168 80q28 18 40 40"/>
    ${lit ? '<defs><linearGradient id="glow"><stop offset="0" stop-color="#ffe48a" stop-opacity="0"/><stop offset=".6" stop-color="#ffe48a" stop-opacity=".85"/></linearGradient></defs><path fill="url(#glow)" d="M312 72L96 112v66z"/>'
      : '<path class="fog" d="M286 24q20-8 38 0t38-2M262 178q24-8 46 0t44 0M10 146q24-8 44 0t42-2"/>'}
    <path class="boat" d="M126 142h30q-4 10-10 10h-12q-6 0-8-10zM140 126v14h-10zM143 122v18h10z"/>${sites}
  </svg>`;
}

export function villagePage(cases) {
  const next = nextStory(cases);
  // 지금 읽는 장. 모두 풀었으면 마지막 장을 보여 준다.
  const ch = next?.chapter ?? CHAPTERS.at(-1), over = chapterDone(cases, ch);
  const n = ch.cases.filter(s => cases[s.id]?.solvedAt).length;
  return `<section class="in village"><div class="chapter"><div><p class="when">${ch.no}장, ${ch.cases.length}편 가운데 ${n}편 해결</p><h1>${ch.title}</h1><p>${over ? ch.epilogue : ch.intro}</p>
      ${next ? `<div class="next"><h2>${next.when}</h2><p>${next.before}</p><a class="btn big" href="#case-${next.id}">${cases[next.id] ? '이어서 추리하기' : '사건 열기'}</a></div>` : '<p>다음 장은 준비하고 있습니다. 그동안 <a href="#home">오늘의 사건</a>을 풀거나 <a href="#people">인물 수첩</a>을 넘겨 보세요.</p>'}</div>
    <div class="paper">${map(ch, cases)}</div></div>
    <h2>지난 이야기</h2>${n ? `<ol class="tale">${ch.cases.filter(s => cases[s.id]?.solvedAt).map(s => { const c = cases[s.id]; return `<li><h3>${s.when}, ${caseTitle(c.puzzle)} ${starMarks(c.stars)}</h3><p>${s.before}</p><p class="say">${face(c.puzzle.cast[c.puzzle.culprit])}<span>“${endingText(c.puzzle)}”</span></p><p>${s.after}</p><a href="#case-${s.id}">동선 다시 보기</a></li>`; }).join('')}</ol>` : '<p>사건을 풀 때마다 이곳에 이야기가 쌓이고, 지도의 창문에 불이 켜집니다.</p>'}
    <div class="row"><a class="btn line" href="#people">인물 수첩 보기</a></div></section>`;
}

export function peoplePage(solved) {
  return `<section class="in"><h1>인물 수첩</h1><p>사건을 풀며 만난 마을 사람들입니다. <a href="#village">마을 이야기</a>를 풀면 알게 된 것이 적힙니다.</p>
    <ul class="people">${notebook(solved).map((b, i) => { const who = PEOPLE[i]; return `<li class="${b.met ? '' : 'unmet'}">${face(i)}<div><h2>${who.name} <small>${who.job}</small></h2>
      ${b.met ? `<p class="met">사건 ${b.met}번에 등장${b.took.length ? `, ${b.took.length}번은 물건을 가져간 사람` : ''}</p>` : '<p class="met">아직 만나지 못했습니다.</p>'}
      ${b.facts.length ? `<ul>${b.facts.map(f => `<li>${f.text} <small>${f.when}</small></li>`).join('')}</ul>` : ''}
      ${b.took.length ? `<p class="met">가져간 물건: ${[...new Set(b.took.map(z => caseTitle(z).replace('사라진 ', '')))].join(', ')}</p>` : ''}</div></li>`; }).join('')}</ul></section>`;
}
// 사건 화면에서 다시 읽는 앞 이야기
export const storyIntro = s => `<details class="before"><summary>${s.when}의 이야기</summary><p>${s.before}</p></details>`;
