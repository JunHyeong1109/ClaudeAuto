// 따라 하며 배우는 연습 사건. 문제를 바꾸면 하던 연습은 처음부터 다시 시작한다(store.js).
export const TUTORIAL_ID = 't-first';
export const TUTORIAL = {
  v: 1, id: TUTORIAL_ID, lv: 'easy', steps: 9, place: 'teahouse', cast: [0, 1, 2], item: 3,
  sol: [[3, 0, 4], [1, 1, 2], [2, 2, 4]], scene: { r: 2, t: 2 }, culprit: 1,
  clues: [
    { k: 'count', r: 2, t: 2, n: 1 },
    { k: 'at', p: 0, t: 0, r: 3 },
    { k: 'meet', p: 0, q: 2, t: 2 },
    { k: 'not', p: 0, t: 1, r: 3 },
    { k: 'went', p: 2, t: 1, r: 2, s: 4 },
    { k: 'stay', p: 2, t: 0 },
    { k: 'visits', p: 1, r: 1, n: 2 },
  ],
};
// 한 걸음: 볼 단서, 이유, 표시할 칸과 방. out이면 "없었다"로 표시한다.
export const LESSON = [
  { clue: 1, p: 0, t: 0, r: 3, why: '단서가 자리를 바로 알려 줍니다.' },
  { clue: 2, p: 2, t: 2, r: 2, out: true, why: '나래는 온실에서 출발해 8시까지 창고에 닿지 못합니다. 함께 있던 보라도 창고에 없었습니다.' },
  { clue: 0, p: 1, t: 2, r: 2, why: '나래도 보라도 아니니, 8시 창고에 있던 사람은 도윤뿐입니다.' },
  { clue: 3, p: 0, t: 1, r: 3, out: true, why: '범인은 드러났습니다. 모두의 동선까지 완성하면 별이 하나 늘어납니다.' },
  { clue: 4, p: 2, t: 1, r: 2, why: '발자국 단서는 두 시각의 자리를 한꺼번에 알려 줍니다. 7시부터 표시합니다.' },
  { clue: 4, p: 2, t: 2, r: 4, why: '같은 발자국이 8시에는 서재에 닿았습니다.' },
  { clue: 2, p: 0, t: 2, r: 4, why: '보라가 8시에 서재에 있었으니, 함께 있던 나래도 서재입니다.' },
  { clue: 5, p: 2, t: 0, r: 2, why: '7시에 창고였으니 6시에도 창고입니다.' },
  { clue: 6, p: 1, t: 0, r: 1, why: '도윤은 8시에 창고에 있었습니다. 주방에 있던 두 번은 6시와 7시입니다.' },
  { clue: 6, p: 1, t: 1, r: 1, why: '남은 한 번은 7시입니다.' },
];
