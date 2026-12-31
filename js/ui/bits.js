// 여러 화면이 함께 쓰는 작은 조각
import { personName } from '../engine/text.js';
import { PEOPLE } from '../data/story.js';

export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const starMarks = (n, label = true) => `<span class="stars" ${label ? `role="img" aria-label="별 ${n}개"` : 'aria-hidden="true"'}>${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
export const face = i => `<span class="chip c${i}" aria-hidden="true">${PEOPLE[i].name[0]}</span>`;
export const chip = (pz, p) => `<span class="chip c${pz.cast[p]}" aria-hidden="true">${personName(pz, p)[0]}</span>`;
