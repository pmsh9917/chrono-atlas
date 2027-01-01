import type { HistoricalEvent, EduLevel } from '../types/history';
import { formatYear } from '../data/events';

export const EDU_LEVEL_META: Record<
  EduLevel,
  { label: string; shortLabel: string; badge: string; desc: string }
> = {
  elementary: {
    label: '초등 모드',
    shortLabel: '초등',
    badge: '🎒',
    desc: '쉬운 이야기체 + 음성(TTS) 읽어주기',
  },
  middle: {
    label: '중등·한능검',
    shortLabel: '중등·시험',
    badge: '📘',
    desc: '교과서 단원 + 핵심 사료 + 한능검 포인트',
  },
  general: {
    label: '일반·심화',
    shortLabel: '심화',
    badge: '🏛',
    desc: '전체 역사 백과사전 해설',
  },
};

// Handcrafted famous primary source excerpts (사료) & exam highlights for top iconic events
const ENRICHED_EXAM_META: Record<
  string,
  {
    unit: string;
    elementarySummary: string;
    primarySource?: string;
    examPoints: string[];
  }
> = {
  'kr-gojoseon-founding': {
    unit: '한국사 Ⅰ. 고조선의 건국과 발전',
    elementarySummary:
      '단군왕검이 "널리 인간을 이롭게 하자(홍익인간)"는 멋진 뜻으로 우리나라 최초의 나라 "고조선"을 세웠어요! 오늘날 10월 3일 개천절이 바로 고조선 생일이랍니다.',
    primarySource: '환웅의 아들 단군왕검이 아사달에 도읍을 정하고 나라를 열어 이름을 조선이라 하였다. (《삼국유사》)',
    examPoints: ['청동기 문화 기반(비파형 동검·고인돌·미송리식 토기)', '제정일치 지배자(단군=제사장, 왕검=정치)', '8조법(생명·재산·노동 중시)'],
  },
  'kr-gwanggaeto': {
    unit: '한국사 Ⅱ. 삼국의 발전과 항쟁',
    elementarySummary:
      '고구려의 영웅 광개토대왕이 넓은 만주 벌판을 정복하고, 신라에 쳐들어온 왜군까지 물리치며 고구려를 동아시아 최강 대국으로 만들었어요!',
    primarySource: '영락 10년 경자년에 보병과 기병 5만을 보내 신라를 구원하게 하였다. (광개토대왕릉비)',
    examPoints: ['영락(永樂) 독자 연호 사용', '신라 내물왕 구원(호우명 그릇) → 금관가야 쇠퇴', '만주·요동 대정복'],
  },
  'kr-salsu': {
    unit: '한국사 Ⅱ. 고구려의 대외 항쟁',
    elementarySummary:
      '수나라가 무려 113만 대군을 이끌고 쳐들어왔지만, 을지문덕 장군이 지혜로운 작전으로 살수(청천강)에서 적군을 크게 무찔러 나라를 구했어요!',
    primarySource: '신묘한 계책은 하늘의 이치를 꿰뚫었으니, 전쟁에 이긴 공이 이미 높도다. 이제 만족하고 그치기를 바라노라. (을지문덕 《여수장우중문시》)',
    examPoints: ['612년 살수대첩(을지문덕)', '수나라 쇠퇴·멸망의 결정적 원인'],
  },
  'kr-silla-unification': {
    unit: '한국사 Ⅱ. 신라의 삼국 통일',
    elementarySummary:
      '백제와 고구려가 무너진 뒤 한반도 전체를 차지하려던 당나라 군대를 신라가 매소성과 기벌포에서 물리치고 삼국을 하나로 통일했어요!',
    examPoints: ['나당전쟁 핵심 전투: 매소성(675, 육전) · 기벌포(676, 해전)', '한계(대동강~원산만 이남)와 의의(자주적 당 축출·민족 문화 융합)'],
  },
  'kr-goryeo-founding': {
    unit: '한국사 Ⅳ. 고려의 건국과 후삼국 통일',
    elementarySummary:
      '왕건이 고구려를 잇는다는 뜻으로 "고려"를 세우고 후삼국을 통일했어요. 외국 상인들이 고려와 무역하면서 우리나라가 세계에 "코리아(Korea)"로 알려지게 되었답니다!',
    primarySource: '우리 동방은 예로부터 당의 풍속을 따랐으나, 땅과 사람이 다르니 굳이 억지로 같게 할 필요는 없다. (태조 《훈요 10조》)',
    examPoints: ['호족 포섭 정책(혼인·사성·사심관·기인)', '서경(평양) 중시 북진 정책', '발해 유민 포용'],
  },
  'kr-jikji': {
    unit: '한국사 Ⅳ. 고려의 과학 기술',
    elementarySummary:
      '고려 사람들이 청주 흥덕사에서 세계에서 가장 오래된 금속활자 책 《직지》를 찍어냈어요! 독일 구텐베르크보다 무려 78년이나 빨랐답니다.',
    examPoints: ['1377년 청주 흥덕사 간행', '현존 세계 최고(最古) 금속활자본(유네스코 세계기록유산)', '구텐베르크 42행 성서(1455)보다 78년 앞섬'],
  },
  'kr-joseon-founding': {
    unit: '한국사 Ⅴ. 조선의 건국과 통치 체제',
    elementarySummary:
      '이성계 장군과 정도전이 새 나라 "조선"을 세우고 수도를 지금의 서울인 "한양"으로 옮겼어요! 이때 지은 궁궐이 바로 경복궁이랍니다.',
    examPoints: ['위화도 회군(1388) → 과전법(1391) → 조선 건국(1392) → 한양 천도(1394)', '정도전: 재상 중심 정치 · 《조선경국전》'],
  },
  'kr-hunminjeongeum': {
    unit: '한국사 Ⅴ. 세종대왕과 민족 문화',
    elementarySummary:
      '한자가 너무 어려워 글을 못 읽는 백성들을 안타까워한 세종대왕이 소리 나는 입과 목 모양을 본떠 세상에서 가장 과학적인 글자 "한글(훈민정음)"을 만들어 주셨어요!',
    primarySource: '나랏말싸미 듕귁에 달아 문자와로 서르 사맛디 아니할쎄, 어린 백성이 니르고져 홀 배 이셔도... 새로 스물여덟 자를 맹가노니 (《훈민정음》 어제 서문)',
    examPoints: ['1443년 창제 · 1446년 반포', '애민 정신 · 자주 정신 · 실용 정신', '《훈민정음 해례본》 유네스코 세계기록유산'],
  },
  'kr-hansando': {
    unit: '한국사 Ⅴ. 임진왜란과 국난 극복',
    elementarySummary:
      '충무공 이순신 장군이 학이 날개를 펼친 모양의 "학익진" 전법과 거북선으로 일본 함대 59척을 무찌르며 바다를 완벽히 지켜낸 위대한 승리예요!',
    examPoints: ['임진왜란 3대 대첩: 한산도(이순신) · 진주(김시민) · 행주(권율)', '남해 제해권 장악 → 일본 수륙병진 작전 좌절'],
  },
  'kr-myeongnyang': {
    unit: '한국사 Ⅴ. 정유재란과 이순신',
    elementarySummary:
      '배가 단 13척밖에 남지 않았지만 이순신 장군은 "신에게는 아직 12척의 배가 있습니다!"라고 외치며 좁은 울돌목의 빠른 물살을 이용해 일본 배 133척을 물리쳤어요!',
    primarySource: '금신전선 상유십이(今臣戰船 尙有十二) — 신에게는 아직 12척의 전선이 남아 있습니다. (이순신 장계)',
    examPoints: ['1597년 정유재란 명량해전(울돌목)', '조선 수군 재건 및 서해 보급로 재차단'],
  },
  'kr-donghak': {
    unit: '한국사 Ⅶ. 동학 농민 운동',
    elementarySummary:
      '나쁜 관리들의 괴롭힘과 외국의 침략에 맞서 전봉준 장군과 농민들이 대나무 창을 들고 일어나 "사람이 곧 하늘이다!"를 외친 자랑스러운 백성들의 혁명이에요.',
    primarySource: '사람을 죽이지 말고 물건을 해치지 말라. 충효를 다하여 세상을 구하고 백성을 편안케 하라. (동학 농민군 4대 강령)',
    examPoints: ['고부 봉기 → 1차 봉기(황토현·전주성·집강소·폐정개혁안 12개조) → 2차 봉기(우금치 전투, 반외세)', '갑오개혁에 영향'],
  },
  'kr-korean-empire': {
    unit: '한국사 Ⅶ. 대한제국과 광무개혁',
    elementarySummary:
      '고종 임금님이 "우리나라는 누구의 간섭도 받지 않는 당당한 자주 국가다!"라며 나라 이름을 "대한제국"으로 바꾸고 전차와 철도를 놓으며 근대화를 추진했어요.',
    examPoints: ['1897년 환구단 황제 즉위 · 국호 대한제국 · 연호 광무', '구본신참(옛것을 근본으로 삼고 새것을 참고함) 광무개혁 · 지계 발급 · 대한국 국제(1899)'],
  },
  'kr-march-1st': {
    unit: '한국사 Ⅷ. 3·1 운동과 대한민국 임시정부',
    elementarySummary:
      '1919년 3월 1일, 유관순 누나를 비롯한 200만 명의 우리 국민이 손에 태극기를 들고 전국에서 평화롭게 "대한 독립 만세!"를 외쳤어요. 이 힘으로 대한민국 임시정부가 세워졌답니다!',
    primarySource: '오등은 자에 아 조선의 독립국임과 조선인의 자주민임을 선언하노라. (《기미독립선언서》, 1919.3.1)',
    examPoints: ['민족자결주의 · 2·8 독립 선언 영향', '무단통치 → 문화통치 전환 계기', '대한민국 임시정부 수립(1919.4) · 중국 5·4 운동에 영향'],
  },
  'kr-liberation-1945': {
    unit: '한국사 Ⅸ. 광복과 대한민국 정부 수립',
    elementarySummary:
      '35년간의 힘들었던 일제강점기가 끝나고 1945년 8월 15일 마침내 우리나라가 빛을 되찾았어요! 하지만 곧 북쪽과 남쪽으로 나뉘는 아픔이 시작되었답니다.',
    examPoints: ['1945.8.15 광복 → 38도선 분할 점령(미·소)', '조선건국준비위원회(여운형) 활동'],
  },
  'kr-korean-war': {
    unit: '한국사 Ⅸ. 6·25 전쟁과 분단 고착',
    elementarySummary:
      '1950년 6월 25일 북한군의 기습 공격으로 같은 민족끼리 싸우는 슬픈 전쟁이 일어났어요. 국군과 16개 나라 유엔군이 힘을 합쳐 자유를 지켜냈고 1953년 휴전했답니다.',
    examPoints: ['1950.6.25 발발 → 낙동강 방어선 → 인천상륙작전(9.15) → 서울 수복(9.28) → 중공군 개입·1·4 후퇴 → 정전협정(1953.7.27)'],
  },
  'kr-june-1987': {
    unit: '한국사 Ⅸ. 민주주의의 발전',
    elementarySummary:
      '1987년 6월, 대학생과 회사원, 수많은 시민들이 거리로 나와 "우리 손으로 대통령을 직접 뽑자!"고 외쳐 마침내 6·29 민주화 선언과 대통령 직선제를 이뤄냈어요!',
    examPoints: ['박종철 고문치사 · 4·13 호헌 조치 · 이한열 희생 → 6월 민주항쟁 → 6·29 선언(5년 단임 대통령 직선제 개헌)'],
  },
  'w-french-rev': {
    unit: '세계사 Ⅳ. 프랑스 혁명과 나폴레옹',
    elementarySummary:
      '프랑스 시민들이 세금은 다 내면서 권리는 없던 불공평한 세상을 바꾸려고 바스티유 감옥을 무너뜨리고 "모든 사람은 자유롭고 평등하다!"는 인권선언을 발표했어요!',
    primarySource: '인간은 태어날 때부터 자유로우며 평등한 권리를 가진다. 모든 주권의 원천은 국민에게 있다. (《인간과 시민의 권리선언》, 1789)',
    examPoints: ['삼부회 소집 → 국민의회(테니스코트 서약) → 바스티유 습격(7.14) → 인권선언(8월) → 공화정·나폴레옹'],
  },
  'w-us-independence': {
    unit: '세계사 Ⅳ. 미국 혁명',
    elementarySummary:
      '영국의 지나친 세금에 맞선 북미 13개 주 사람들이 독립전쟁에서 승리해 왕이 없는 세계 최초의 근대 민주공화국 "미국"을 세웠어요!',
    primarySource: '모든 인간은 평등하게 태어났으며, 생명과 자유와 행복을 추구할 양도할 수 없는 권리를 부여받았다. (《미국 독립선언서》, 1776)',
    examPoints: ['보스턴 차 사건(1773) → 독립선언서(1776.7.4) → 요크타운 전투 → 파리 조약(1783) → 연방헌법(1787)'],
  },
  'w-magna-carta': {
    unit: '세계사 Ⅱ. 중세 서유럽과 의회 정치',
    elementarySummary:
      '영국 귀족들이 제멋대로 세금을 걷던 존 왕에게 "왕도 법을 지켜야 해요!"라는 약속 문서 "마그나 카르타(대헌장)"에 서명하게 했어요.',
    primarySource: '어떠한 자유민도 적법한 재판이나 국법에 의하지 않고는 체포되거나 재산을 빼앗기지 않는다. (《마그나 카르타》, 1215)',
    examPoints: ['1215년 존 왕 서명', '영국 입헌군주제와 의회 정치의 출발점'],
  },
};

/**
 * Friendly simplification helper when an event doesn't have a custom elementarySummary yet.
 */
function simplifyForElementary(ev: HistoricalEvent): string {
  const yearTxt = formatYear(ev.year, ev.month);
  let text = ev.summary
    .replace(/성리학 이념을 바탕으로/g, '유교의 가르침을 바탕으로')
    .replace(/구본신참의/g, '옛것을 지키며 새 기술을 배우는')
    .replace(/율령을 반포/g, '나라의 법을 정해 발표')
    .replace(/중앙집권/g, '왕 중심으로 나라를 하나로 모으는')
    .replace(/수조권/g, '세금을 걷을 권리')
    .replace(/사대교린/g, '이웃 나라와 평화롭게 지내는 외교')
    .replace(/불평등 조약/g, '우리나라에 아주 불리한 약속')
    .replace(/제국주의/g, '강한 나라가 약한 나라를 빼앗으려던')
    .replace(/봉건제/g, '왕과 영주가 땅을 나눠 다스리던 제도')
    .replace(/했습니다\./g, '했어요.')
    .replace(/되었습니다\./g, '되었어요.')
    .replace(/였습니다\./g, '였어요.')
    .replace(/입니다\./g, '이에요.')
    .replace(/있습니다\./g, '있어요.')
    .replace(/남겼습니다\./g, '남겼어요.')
    .replace(/열었습니다\./g, '열었어요.')
    .replace(/이루었습니다\./g, '이루었어요.')
    .replace(/물리쳤습니다\./g, '물리쳤어요.')
    .replace(/격퇴했습니다\./g, '물리쳤어요.')
    .replace(/창제/g, '새로 만듦')
    .replace(/반포/g, '세상에 널리 알림');

  return `${yearTxt}에 ${ev.locationName}에서 일어난 이야기예요! ${text}`;
}

export function inferCurriculumUnit(ev: HistoricalEvent): string {
  if (ev.curriculumUnit) return ev.curriculumUnit;
  if (ENRICHED_EXAM_META[ev.id]?.unit) return ENRICHED_EXAM_META[ev.id].unit;

  if (ev.region === 'korea') {
    if (ev.year < -57) return '한국사 Ⅰ. 선사 문화와 고조선';
    if (ev.year <= 676) return '한국사 Ⅱ. 삼국의 성립과 발전';
    if (ev.year <= 917) return '한국사 Ⅲ. 남북국 시대의 전개';
    if (ev.year <= 1391) return '한국사 Ⅳ. 고려의 성립과 변천';
    if (ev.year <= 1600) return '한국사 Ⅴ. 조선 전기의 정치와 문화';
    if (ev.year <= 1862) return '한국사 Ⅵ. 조선 후기 사회 변동';
    if (ev.year <= 1910) return '한국사 Ⅶ. 근대 국가 수립 운동';
    if (ev.year <= 1945) return '한국사 Ⅷ. 일제 강점기와 독립운동';
    return '한국사 Ⅸ. 현대 대한민국의 발전';
  }
  if (ev.year < -500) return '세계사 Ⅰ. 인류 문명의 형성';
  if (ev.year <= 500) return '세계사 Ⅱ. 고대 제국과 고전 문화';
  if (ev.year <= 1450) return '세계사 Ⅱ. 중세 세계의 형성과 교류';
  if (ev.year <= 1788) return '세계사 Ⅲ. 근세 세계와 신항로 개척';
  if (ev.year <= 1913) return '세계사 Ⅳ. 시민혁명·산업화·제국주의';
  if (ev.year <= 1945) return '세계사 Ⅴ. 양차 세계대전과 격변기';
  return '세계사 Ⅵ. 냉전과 21세기 현대 세계';
}

export interface FormattedEventContent {
  bodyText: string;
  secondaryLabel: string;
  secondaryText: string;
  curriculumUnit: string;
  examPoints: string[];
  primarySource?: string;
  ttsScript: string;
}

export function formatEventForLevel(ev: HistoricalEvent, level: EduLevel): FormattedEventContent {
  const enriched = ENRICHED_EXAM_META[ev.id];
  const unit = inferCurriculumUnit(ev);
  const primarySource = ev.primarySource || enriched?.primarySource;

  const examPoints =
    ev.examPoints && ev.examPoints.length > 0
      ? ev.examPoints
      : enriched?.examPoints || [
          `발생 시기: ${formatYear(ev.year, ev.month, ev.day)} (${ev.polity || ev.locationName})`,
          `핵심 키워드: ${ev.keywords.slice(0, 4).join(' · ')}`,
          `역사적 의의: ${ev.impact}`,
        ];

  if (level === 'elementary') {
    const elemBody = ev.elementarySummary || enriched?.elementarySummary || simplifyForElementary(ev);
    const elemImpact = ev.impact
      .replace(/되었습니다\./g, '되었어요!')
      .replace(/했습니다\./g, '했어요!')
      .replace(/입니다\./g, '이에요!');
    return {
      bodyText: elemBody,
      secondaryLabel: '⭐ 꼭 기억할 한 줄 포인트',
      secondaryText: elemImpact,
      curriculumUnit: unit,
      examPoints,
      primarySource,
      ttsScript: `${formatYear(ev.year, ev.month)}, ${ev.title}. ${elemBody} 기억해 둘 점은, ${elemImpact}`,
    };
  }

  if (level === 'middle') {
    return {
      bodyText: ev.summary,
      secondaryLabel: '📝 역사적 의의 & 인과관계',
      secondaryText: ev.impact,
      curriculumUnit: unit,
      examPoints,
      primarySource,
      ttsScript: `${unit}. ${formatYear(ev.year, ev.month)}, ${ev.title}. ${ev.summary} 시험 핵심은, ${examPoints.join(', ')}입니다.`,
    };
  }

  return {
    bodyText: ev.summary,
    secondaryLabel: '역사에 남긴 영향',
    secondaryText: ev.impact,
    curriculumUnit: unit,
    examPoints,
    primarySource,
    ttsScript: `${formatYear(ev.year, ev.month)}, ${ev.title}. ${ev.summary} ${ev.impact}`,
  };
}
