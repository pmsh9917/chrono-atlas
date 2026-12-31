import type { PrologueStage, EraBand } from '../types/history';

/**
 * 창조론(성경 창세기) 기반 태초의 서막 프롤로그:
 * 천지창조 → 에덴동산 → 노아의 대홍수 → 바벨탑과 민족 분산 → 고대 국가·고조선의 시작
 */
export const PROLOGUE_STAGES: PrologueStage[] = [
  {
    id: 'creation-universe',
    order: 0,
    timeLabel: '태초 · 창조의 6일',
    shortLabel: '천지창조',
    title: '태초에 하나님이 천지를 창조하시니라',
    subtitle: 'Creation of Heaven, Earth & Light (Genesis 1)',
    summary:
      '하나님의 말씀으로 빛과 어둠이 나뉘고, 궁창과 바다와 육지가 드러나며, 해와 달과 별, 땅의 모든 식물과 생물이 각기 종류대로 창조되었습니다. 여섯째 날, 하나님은 당신의 형상을 따라 첫 사람 아담과 하와를 창조하시고 온 땅을 다스리도록 축복하셨습니다.',
    impact: '우연이 아닌 창조주의 설계와 목적 가운데 시간과 공간, 지구와 인류 역사의 막이 올랐습니다.',
    visualMode: 'creation_light',
    accentColor: '#fbbf24',
    highlights: [
      { label: '창조의 순서', value: '빛 → 하늘·바다·땅 → 해·달·별 → 생명·인류' },
      { label: '핵심 기록', value: '창세기 1장 · 안식일 제정' },
    ],
    keyPoints: [
      {
        lat: 33.0,
        lng: 44.0,
        label: '창조의 빛과 땅의 기초',
        detail: '온 지구에 빛과 생명, 질서가 부여된 인류사의 첫날',
      },
    ],
  },
  {
    id: 'eden-garden',
    order: 1,
    timeLabel: '창조 직후 · 에덴 시대',
    shortLabel: '에덴동산',
    title: '에덴동산과 최초 인류 문명의 시작',
    subtitle: 'Garden of Eden & The Four Rivers (Genesis 2)',
    summary:
      '동방의 에덴에 아름다운 동산이 세워졌으며, 그곳에서 발원한 강이 비손·기혼·힛데겔(티그리스)·유브라데(유프라테스) 네 강으로 갈라져 흘렀습니다. 아담과 하와의 후손들은 농경과 목축, 악기와 청동·철기 기술을 일구며 초기 인류 공동체를 형성했습니다.',
    impact: '메소포타미아(티그리스·유프라테스 유역)가 인류 최초 문명의 요람이 되는 역사적 배경이 되었습니다.',
    visualMode: 'eden',
    accentColor: '#34d399',
    highlights: [
      { label: '중심 지리', value: '티그리스 · 유프라테스강 유역' },
      { label: '초기 문화', value: '농경 · 목축 · 음악 · 금속 세공' },
    ],
    keyPoints: [
      {
        lat: 31.0,
        lng: 47.4,
        label: '티그리스·유프라테스 합류지',
        detail: '창세기 2장에 기록된 힛데겔과 유브라데 강 유역',
      },
      {
        lat: 38.4,
        lng: 41.2,
        label: '상부 메소포타미아 발원지',
        detail: '비옥한 초승달 지대의 상류 강줄기',
      },
    ],
  },
  {
    id: 'noah-flood',
    order: 2,
    timeLabel: '노아의 시대 · 대홍수',
    shortLabel: '노아 대홍수',
    title: '노아의 대홍수와 아라랏산의 새 출발',
    subtitle: 'The Great Flood & Mount Ararat (Genesis 6–9)',
    summary:
      '온 땅을 덮은 전 지구적 대홍수 심판 속에서 의인 노아와 가족, 그리고 각 종류의 동물들이 방주를 통해 보존되었습니다. 깊음의 샘이 터지고 물이 물러가며 거대한 산맥과 대륙 지형이 재편되었고, 방주는 튀르키예 동부 아라랏산에 머물러 무지개 언약과 함께 새 시대가 열렸습니다.',
    impact: '전 세계 수백 개 민족의 대홍수 설화의 기원이 되었으며, 노아의 세 아들(셈·함·야벳)을 통해 오늘날 온 세계 민족이 다시 번성했습니다.',
    visualMode: 'flood',
    accentColor: '#38bdf8',
    highlights: [
      { label: '방주 정착지', value: '아라랏산 (튀르키예 동부)' },
      { label: '새 언약', value: '무지개 언약 · 셈·함·야벳 계보' },
    ],
    keyPoints: [
      {
        lat: 39.7,
        lng: 44.3,
        label: '아라랏산 (Mount Ararat)',
        detail: '대홍수 이후 노아의 방주가 안착하고 새 인류사가 시작된 산',
      },
    ],
  },
  {
    id: 'babel-dispersion',
    order: 3,
    timeLabel: '바벨탑 · 민족의 분산',
    shortLabel: '바벨탑 분산',
    title: '바벨탑 사건과 온 땅으로 퍼진 민족과 언어',
    subtitle: 'Tower of Babel & Dispersion of Nations (Genesis 11)',
    summary:
      '하나의 언어를 쓰던 인류가 시날 평원(바빌론 지역)에 모여 하늘에 닿는 바벨탑을 쌓으려 하자, 하나님께서 언어를 혼잡하게 하시어 온 지면으로 흩으셨습니다. 셈·함·야벳의 후손들은 각 언어와 족속을 따라 유럽, 아프리카, 인도, 동아시아와 한반도, 아메리카 대륙까지 퍼져나가 민족과 나라를 세웠습니다.',
    impact: '세계의 다양한 언어권과 민족, 그리고 대륙별 고대 국가들이 동시에 탄생하는 결정적 분기점이 되었습니다.',
    visualMode: 'babel',
    accentColor: '#f59e0b',
    highlights: [
      { label: '출발 거점', value: '시날 평원 (메소포타미아 바벨)' },
      { label: '세계 확산', value: '유럽 · 아프리카 · 아시아 · 한반도 · 아메리카' },
    ],
    keyPoints: [
      {
        lat: 32.54,
        lng: 44.42,
        label: '시날 평원 · 바벨',
        detail: '언어가 나뉘고 모든 민족이 사방으로 흩어지기 시작한 중심지',
      },
      {
        lat: 30.0,
        lng: 31.2,
        label: '이집트 · 북아프리카 진출',
        detail: '함 계열(미스라임 등)이 나일강 유역에 정착해 고대 이집트 형성',
      },
      {
        lat: 39.03,
        lng: 125.76,
        label: '동방 한반도 정착',
        detail: '동아시아·요동과 한반도에 정착해 고조선 문명을 일으킴',
      },
      {
        lat: 41.9,
        lng: 12.5,
        label: '유럽·지중해 진출',
        detail: '야벳 계열이 아나톨리아와 지중해·유럽 전역으로 확산',
      },
    ],
    arcs: [
      { from: [44.4, 32.5], to: [31.2, 29.8], label: '이집트·아프리카' },
      { from: [44.4, 32.5], to: [18.0, 45.0], label: '유럽·지중해' },
      { from: [44.4, 32.5], to: [70.0, 27.0], label: '인더스·남아시아' },
      { from: [44.4, 32.5], to: [114.0, 35.0], label: '동아시아·황허' },
      { from: [114.0, 35.0], to: [127.0, 38.0], label: '한반도 정착' },
      { from: [70.0, 27.0], to: [134.0, -24.0], label: '동남아·오세아니아' },
      { from: [114.0, 35.0], to: [168.0, 65.0], label: '동북 시베리아 경로' },
      { from: [168.0, 65.0], to: [-98.0, 22.0], label: '아메리카 대륙' },
      { from: [-98.0, 22.0], to: [-72.0, -15.0], label: '남아메리카' },
    ],
  },
  {
    id: 'first-nations',
    order: 4,
    timeLabel: 'BC 3000 ~ BC 2333',
    shortLabel: '고대 국가 탄생',
    title: '고대 문명과 고조선 — 나라들의 시대가 열리다',
    subtitle: 'Rise of Ancient Civilizations & Gojoseon',
    summary:
      '온 땅에 정착한 민족들이 수메르·이집트·인더스·황허 유역에서 도시와 문자, 법전을 세웠고, 동방 한반도와 요동에서는 BC 2333년 우리 민족 최초의 국가 고조선이 건국되었습니다. 이제 지도 위에서 5천 년간 이어질 나라들의 흥망성쇠가 펼쳐집니다.',
    impact: '고대 4대 문명과 고조선의 등장으로 인류의 본격적인 국가사·세계사·한국사가 시작됩니다.',
    visualMode: 'first_nations',
    accentColor: '#38bdf8',
    highlights: [
      { label: '한국사 출발', value: 'BC 2333년 고조선 건국' },
      { label: '세계사 출발', value: '메소포타미아 · 이집트 · 인더스 · 황허' },
    ],
    keyPoints: [
      { lat: 31.32, lng: 45.64, label: '메소포타미아(수메르)', detail: '최초의 도시국가와 쐐기문자 기록' },
      { lat: 29.98, lng: 31.13, label: '고대 이집트', detail: '나일강 통일 왕국과 피라미드 문명' },
      { lat: 27.32, lng: 68.14, label: '인더스 문명', detail: '계획도시 모헨조다로와 하라파' },
      { lat: 39.03, lng: 125.76, label: '고조선 (한반도)', detail: '홍익인간 이념으로 세워진 우리 최초의 국가' },
    ],
  },
];

export const ERA_BANDS: EraBand[] = [
  {
    id: 'prologue',
    name: '창조 · 바벨탑 프롤로그',
    shortName: '태초·창조',
    startYear: -10000,
    endYear: -3001,
    isPrologue: true,
    prologueIndex: 0,
    color: '#fbbf24',
    description: '천지창조, 에덴동산, 노아의 대홍수, 바벨탑 민족 분산과 고대 국가의 시작',
  },
  {
    id: 'ancient-civ',
    name: '고대 문명과 고조선',
    shortName: '고대·고조선',
    startYear: -3000,
    endYear: -500,
    color: '#f59e0b',
    description: '4대 문명과 이스라엘 왕국, 고조선 건국, 청동기·철기 국가의 등장',
  },
  {
    id: 'classical',
    name: '고전 제국과 삼국시대',
    shortName: '고전·삼국',
    startYear: -499,
    endYear: 500,
    color: '#ef4444',
    description: '그리스·로마·한나라의 패권, 고구려·백제·신라·가야의 각축',
  },
  {
    id: 'medieval',
    name: '중세 세계와 남북국·고려',
    shortName: '중세·고려',
    startYear: 501,
    endYear: 1391,
    color: '#06b6d4',
    description: '통일신라·발해·고려, 이슬람 황금기, 십자군과 몽골 대제국',
  },
  {
    id: 'early-modern',
    name: '대항해 시대와 조선',
    shortName: '대항해·조선',
    startYear: 1392,
    endYear: 1788,
    color: '#3b82f6',
    description: '조선 건국·훈민정음·임진왜란, 르네상스, 신항로 개척과 오스만',
  },
  {
    id: 'modern-empire',
    name: '산업혁명·근대화·제국주의',
    shortName: '근대·개항',
    startYear: 1789,
    endYear: 1913,
    color: '#ec4899',
    description: '프랑스 혁명, 나폴레옹, 산업혁명, 대한제국과 제국주의 열강 충돌',
  },
  {
    id: 'world-wars',
    name: '세계대전·독립·냉전',
    shortName: '세계대전·냉전',
    startYear: 1914,
    endYear: 1991,
    color: '#f97316',
    description: '1·2차 세계대전, 3·1운동·광복·6·25전쟁, 냉전과 대한민국 산업화·민주화',
  },
  {
    id: 'contemporary',
    name: '디지털·AI 시대 (현재)',
    shortName: '현대·2026',
    startYear: 1992,
    endYear: 2026,
    color: '#10b981',
    description: '세계화, 인터넷·스마트폰·AI 혁명, K-컬처와 2026년의 지구촌',
  },
];
