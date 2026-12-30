// 등장인물과 물건. 저장된 사건이 순번으로 참조하므로 뒤에만 추가한다.
export const PEOPLE = [
  { name: '나래', job: '우편배달부', motive: '받는 이의 이름이 지워진 소포가 있었어요. {을} 보면 주인을 알 수 있을 것 같았죠.' },
  { name: '도윤', job: '제빵사', motive: '축제에 낼 빵의 모양을 {에서} 따오고 싶었습니다. 본만 뜨고 돌려놓으려 했어요.' },
  { name: '보라', job: '사진가', motive: '해가 지기 전 마지막 빛에 {을} 꼭 찍어 두고 싶었어요. 허락을 구할 틈이 없었습니다.' },
  { name: '한결', job: '시계공', motive: '{에} 금이 간 걸 저만 알아챘더군요. 몰래 고쳐서 아침에 놓아둘 생각이었습니다.' },
  { name: '미소', job: '약초상', motive: '{에} 곰팡이가 피기 시작했어요. 말리면 낫는데, 말하면 다들 버리자고 할까 봐서요.' },
  { name: '태오', job: '뱃사공', motive: '할머니가 젊을 때 잃어버린 것과 똑같았습니다. {을} 한 번만 보여 드리고 싶었어요.' },
  { name: '연두', job: '화가', motive: '새 간판에 {을} 그리기로 했는데, 기억만으로는 도무지 그려지지 않더라고요.' },
  { name: '구름', job: '악사', motive: '{을} 두드리면 나는 소리가 새 노래의 첫 음이었어요. 그 소리를 잊기 전에 적고 싶었죠.' },
];
export const ITEMS = [
  '은방울', '낡은 지도', '파란 찻잔', '태엽 새', '유리 등잔', '놋쇠 나침반', '자개 상자', '나무 오리', '별무늬 접시', '종이 연',
];
// sample: 단서를 하나 고를 때 견주는 후보 수(클수록 단서가 적다), tries: 만들어 보고 고르는 벌 수
// gen: 생성 방식의 판. 이 난이도에서 같은 이름의 사건 내용이 달라지게 고치면 올린다.
export const LEVELS = {
  easy: { name: '산책', note: '3명, 네 시각', people: 3, times: 4, places: ['teahouse', 'postoffice'], direct: 2, sample: 30, tries: 5, gen: 1 },
  mid: { name: '탐문', note: '4명, 다섯 시각', people: 4, times: 5, places: ['inn', 'library'], direct: 3, sample: 40, tries: 5, gen: 1 },
  hard: { name: '미궁', note: '5명, 여섯 시각', people: 5, times: 6, places: ['theater', 'lighthouse'], direct: 3, sample: 250, tries: 4, gen: 2 },
};
export const FIRST_HOUR = 6;
export const hour = t => `${FIRST_HOUR + t}시`;
