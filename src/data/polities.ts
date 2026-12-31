import type { PolityInfo } from '../types/history';
import { POLITY_NAME_KO, translateOwnedName } from './polityNames';

export const POLITY_LORE: PolityInfo[] = [
  // === KOREA ===
  {
    key: 'gojoseon',
    nameKo: '고조선',
    nameEn: 'Gojoseon',
    period: 'BC 2333 ~ BC 108',
    capital: '아사달 · 왕검성',
    region: 'korea',
    color: '#f59e0b',
    summary: '한반도와 요동 지역에 세워진 한국사 최초의 국가입니다. 단군 신화와 8조법으로 대표되며 청동기·철기 문화를 꽃피웠습니다.',
    notableFigures: ['단군왕검', '위만', '우거왕'],
    aliases: ['Gojoseon', 'Koreans', 'Paleo-Koreans', 'Choson (Gojoseon)'],
  },
  {
    key: 'goguryeo',
    nameKo: '고구려',
    nameEn: 'Goguryeo',
    period: 'BC 37 ~ AD 668',
    capital: '졸본 · 국내성 · 평양성',
    region: 'korea',
    color: '#ef4444',
    summary: '만주와 한반도 북부를 아우른 동북아시아의 대제국입니다. 광개토대왕과 장수왕 때 전성기를 누렸으며 수·당의 침략을 막아냈습니다.',
    notableFigures: ['동명성왕(주몽)', '광개토대왕', '장수왕', '을지문덕', '연개소문'],
    aliases: ['Koguryo', 'Goguryeo'],
  },
  {
    key: 'baekje',
    nameKo: '백제',
    nameEn: 'Baekje',
    period: 'BC 18 ~ AD 660',
    capital: '위례성 · 웅진 · 사비',
    region: 'korea',
    color: '#3b82f6',
    summary: '한강 유역에서 시작해 해상 교역과 세련된 불교 문화를 꽃피운 왕국입니다. 일본 아스카 문화 형성에 결정적 영향을 주었습니다.',
    notableFigures: ['온조왕', '근초고왕', '무령왕', '성왕', '계백'],
    aliases: ['Paekche', 'Baekje'],
  },
  {
    key: 'silla',
    nameKo: '신라',
    nameEn: 'Silla',
    period: 'BC 57 ~ AD 935',
    capital: '서라벌(경주)',
    region: 'korea',
    color: '#eab308',
    summary: '한반도 동남부에서 출발해 화랑도와 뛰어난 외교·군사력으로 삼국통일을 이룩하고 천년 왕조의 찬란한 황금 문화를 남겼습니다.',
    notableFigures: ['박혁거세', '진흥왕', '선덕여왕', '김유신', '문무왕', '원효'],
    aliases: ['Silla', 'Unified Silla'],
  },
  {
    key: 'gaya',
    nameKo: '가야 연맹',
    nameEn: 'Gaya Confederacy',
    period: 'AD 42 ~ AD 562',
    capital: '김해(금관가야) · 고령(대가야)',
    region: 'korea',
    color: '#f97316',
    summary: '낙동강 하류의 풍부한 철을 바탕으로 해상 교역을 주도한 연맹 왕국입니다. 뛰어난 철기·갑옷과 가야금 문화를 남겼습니다.',
    notableFigures: ['김수로왕', '우륵'],
    aliases: ['Gaya', 'Kaya'],
  },
  {
    key: 'balhae',
    nameKo: '발해',
    nameEn: 'Balhae',
    period: '698 ~ 926',
    capital: '동모산 · 상경 용천부',
    region: 'korea',
    color: '#ec4899',
    summary: '고구려 유민 대조영이 만주와 연해주에 건국하여 통일신라와 남북국 시대를 이루었으며, 전성기에는 해동성국이라 불렸습니다.',
    notableFigures: ['대조영(고왕)', '무왕', '문왕', '선왕'],
    aliases: ['Parhae', 'Balhae', 'Bohai'],
  },
  {
    key: 'goryeo',
    nameKo: '고려',
    nameEn: 'Goryeo',
    period: '918 ~ 1392',
    capital: '개경(개성)',
    region: 'korea',
    color: '#10b981',
    summary: '후삼국을 재통일하고 오늘날 "Korea"라는 국명의 기원이 된 왕조입니다. 고려청자, 팔만대장경, 세계 최초 금속활자 직지를 남겼습니다.',
    notableFigures: ['태조 왕건', '서희', '강감찬', '윤관', '공민왕', '최무선'],
    aliases: ['Goryeo', 'Koryo'],
  },
  {
    key: 'joseon',
    nameKo: '조선',
    nameEn: 'Joseon',
    period: '1392 ~ 1897',
    capital: '한양(서울)',
    region: 'korea',
    color: '#0ea5e9',
    summary: '500년 넘게 이어진 유교 국가로, 훈민정음 창제와 과학 기술·실학이 발전했으며 임진왜란과 호란 등 숱한 국난을 극복했습니다.',
    notableFigures: ['태조 이성계', '세종대왕', '장영실', '이순신', '정조', '정약용'],
    aliases: ['Joseon', 'Choson'],
  },
  {
    key: 'korean_empire',
    nameKo: '대한제국',
    nameEn: 'Korean Empire',
    period: '1897 ~ 1910',
    capital: '한성(서울)',
    region: 'korea',
    color: '#6366f1',
    summary: '고종이 자주독립과 근대화를 목표로 선포한 황제국입니다. 광무개혁을 추진했으나 일제의 침략으로 국권을 상실했습니다.',
    notableFigures: ['고종 황제', '안중근', '이준'],
    aliases: ['Korean Empire'],
  },
  {
    key: 'south_korea',
    nameKo: '대한민국',
    nameEn: 'Republic of Korea',
    period: '1948 ~ 현재',
    capital: '서울',
    region: 'korea',
    color: '#38bdf8',
    summary: '식민지 해방과 한국전쟁의 폐허를 딛고 한강의 기적(산업화)과 민주화를 동시에 이룬 세계 10위권 선진국이자 문화·기술 강국입니다.',
    notableFigures: ['김구', '이승만', '박정희', '김대중', '손흥민', '한강'],
    aliases: ['Korea, Republic of', 'South Korea', 'Republic of Korea', 'Korea (USA)'],
  },
  {
    key: 'north_korea',
    nameKo: '북한 (조선민주주의인민공화국)',
    nameEn: 'North Korea',
    period: '1948 ~ 현재',
    capital: '평양',
    region: 'korea',
    color: '#f43f5e',
    summary: '1948년 한반도 북부에 수립된 분단 체제로, 6·25 전쟁 이후 휴전선을 경계로 대한민국과 대치하고 있습니다.',
    aliases: ["Korea, Democratic People's Republic of", 'North Korea', 'Korea (USSR)'],
  },

  // === EAST ASIA ===
  {
    key: 'han',
    nameKo: '한나라',
    nameEn: 'Han Empire',
    period: 'BC 202 ~ AD 220',
    capital: '장안 · 낙양',
    region: 'east_asia',
    color: '#e11d48',
    summary: '중국 최초의 장기 통일 제국 중 하나로, 실크로드를 개척하고 유교를 통치 이념으로 정립하여 동아시아 문명의 틀을 세웠습니다.',
    notableFigures: ['유방(한고조)', '한무제', '사마천', '채륜'],
    aliases: ['Han Empire', 'Han', 'Western Han', 'Eastern Han'],
  },
  {
    key: 'tang',
    nameKo: '당나라',
    nameEn: 'Tang Empire',
    period: '618 ~ 907',
    capital: '장안',
    region: 'east_asia',
    color: '#f97316',
    summary: '동아시아 국제 문화권의 중심지이자 코스모폴리탄 대제국으로, 율령·한자·불교 문화가 주변국에 폭넓게 퍼졌습니다.',
    notableFigures: ['당태종 이세민', '측천무후', '이백', '두보'],
    aliases: ['Tang Empire', 'Tang', 'Tang Dynasty'],
  },
  {
    key: 'song',
    nameKo: '송나라',
    nameEn: 'Song Dynasty',
    period: '960 ~ 1279',
    capital: '카이펑 · 항저우',
    region: 'east_asia',
    color: '#14b8a6',
    summary: '화약·나침반·활판인쇄술과 지폐가 발달한 중세 세계 최고 수준의 경제·과학·문화 강국이었습니다.',
    notableFigures: ['조광윤', '주희', '소동파'],
    aliases: ['Song Empire', 'Song', 'Northern Song', 'Southern Song'],
  },
  {
    key: 'mongol',
    nameKo: '몽골 제국 (원나라)',
    nameEn: 'Mongol Empire',
    period: '1206 ~ 1368',
    capital: '카라코룸 · 대도(베이징)',
    region: 'east_asia',
    color: '#06b6d4',
    summary: '칭기즈 칸이 건국한 인류 역사상 가장 넓은 연속 육지 제국입니다. 유라시아 전역을 연결하는 "팍스 몽골리카"를 열었습니다.',
    notableFigures: ['칭기즈 칸', '쿠빌라이 칸', '바투 칸'],
    aliases: ['Mongol Empire', 'Great Khanate', 'Yuan Empire', 'Ilkhanate', 'Chagatai Khanate', 'Khanate of the Golden Horde', 'Golden Horde'],
  },
  {
    key: 'ming',
    nameKo: '명나라',
    nameEn: 'Ming Empire',
    period: '1368 ~ 1644',
    capital: '난징 · 베이징',
    region: 'east_asia',
    color: '#d97706',
    summary: '몽골 원나라를 몰아내고 한족 왕조를 부활시켰으며, 자금성 건설과 정화의 대원정으로 위세를 떨쳤습니다.',
    notableFigures: ['주원장(홍무제)', '영락제', '정화'],
    aliases: ['Ming Chinese Empire', 'Ming Empire', 'Ming'],
  },
  {
    key: 'qing',
    nameKo: '청나라 (만주 제국)',
    nameEn: 'Qing Empire',
    period: '1636 ~ 1912',
    capital: '베이징',
    region: 'east_asia',
    color: '#eab308',
    summary: '만주족이 세운 중국 최후의 황제국으로, 강희·옹정·건륭 시대에 광대한 영토와 번영을 누렸으나 아편전쟁 이후 쇠퇴했습니다.',
    notableFigures: ['누르하치', '강희제', '건륭제', '서태후'],
    aliases: ['Manchu Empire', 'Qing Empire', 'Qing', 'Manchuria'],
  },
  {
    key: 'china',
    nameKo: '중화인민공화국 (중국)',
    nameEn: 'China',
    period: '1949 ~ 현재',
    capital: '베이징',
    region: 'east_asia',
    color: '#dc2626',
    summary: '국공내전 이후 수립되어 개혁개방을 통해 세계 2위 경제 대국으로 부상한 동아시아의 강대국입니다.',
    notableFigures: ['마오쩌둥', '덩샤오핑'],
    aliases: ['China', "People's Republic of China", 'Republic of China'],
  },
  {
    key: 'japan',
    nameKo: '일본',
    nameEn: 'Japan',
    period: '고대 ~ 현재',
    capital: '교토 · 에도(도쿄)',
    region: 'east_asia',
    color: '#fb7185',
    summary: '야마토 정권과 막부 시대를 거쳐 메이지 유신으로 근대화한 뒤 제국주의 팽창과 패전을 겪고 전후 경제·기술 대국으로 성장했습니다.',
    notableFigures: ['도요토미 히데요시', '도쿠가와 이에야스', '메이지 천황'],
    aliases: [
      'Japan',
      'Empire of Japan',
      'Imperial Japan',
      'Imperial Japan (Fujiwara)',
      'Shogun Japan (Kamakura)',
      'Japan (Muromachi Shogunate)',
      'Japan (Warring States)',
      'Tokugawa Shogunate',
      'Japan (USA)',
    ],
  },

  // === EUROPE & MEDITERRANEAN ===
  {
    key: 'roman',
    nameKo: '로마 제국',
    nameEn: 'Roman Empire',
    period: 'BC 27 ~ AD 476 (동로마 1453)',
    capital: '로마 · 콘스탄티노폴리스',
    region: 'europe',
    color: '#be123c',
    summary: '지중해 전역을 통일하여 "팍스 로마나"를 이루었으며, 법학·건축·도로망·라틴어와 기독교를 통해 서구 문명의 토대를 닦았습니다.',
    notableFigures: ['율리우스 카이사르', '아우구스투스', '트라야누스', '콘스탄티누스 대제'],
    aliases: ['Roman Empire', 'Roman Republic', 'Western Roman Empire', 'Eastern Roman Empire'],
  },
  {
    key: 'byzantine',
    nameKo: '비잔틴 제국 (동로마)',
    nameEn: 'Byzantine Empire',
    period: '395 ~ 1453',
    capital: '콘스탄티노폴리스',
    region: 'europe',
    color: '#9333ea',
    summary: '서로마 멸망 후에도 천 년간 존속하며 그리스·로마 고전 문화와 동방 정교회를 보존·전파한 동지중해의 보루입니다.',
    notableFigures: ['유스티니아누스 1세', '바실리오스 2세'],
    aliases: ['Byzantine Empire'],
  },
  {
    key: 'macedon',
    nameKo: '알렉산드로스 제국 (마케도니아)',
    nameEn: 'Macedonian Empire',
    period: 'BC 336 ~ BC 323',
    capital: '펠라 · 바빌론',
    region: 'europe',
    color: '#8b5cf6',
    summary: '알렉산드로스 대왕이 그리스에서 페르시아·이집트·인도 북서부까지 정복하며 동서 융합의 헬레니즘 문화를 열었습니다.',
    notableFigures: ['알렉산드로스 대왕', '필리포스 2세'],
    aliases: ['Macedonian Empire', 'Empire of Alexander', 'Macedonia'],
  },
  {
    key: 'hre',
    nameKo: '신성 로마 제국',
    nameEn: 'Holy Roman Empire',
    period: '962 ~ 1806',
    capital: '빈 · 프라하 등',
    region: 'europe',
    color: '#f59e0b',
    summary: '중부 유럽의 수많은 영방과 자유도시가 느슨하게 연합한 제국으로, 종교개혁과 30년 전쟁 등 유럽사의 중심 무대였습니다.',
    notableFigures: ['오토 1세', '카를 5세'],
    aliases: ['Holy Roman Empire'],
  },
  {
    key: 'uk',
    nameKo: '영국 (대영제국)',
    nameEn: 'United Kingdom / British Empire',
    period: '1707 ~ 현재',
    capital: '런던',
    region: 'europe',
    color: '#e11d48',
    summary: '산업혁명의 발상지이자 "해가 지지 않는 제국"으로 19세기 세계 패권을 쥐었으며, 의회 민주주의와 영어를 전 세계로 확산시켰습니다.',
    notableFigures: ['엘리자베스 1세', '빅토리아 여왕', '윈스턴 처칠', '아이작 뉴턴'],
    aliases: ['United Kingdom', 'British Empire', 'Great Britain', 'England', 'Kingdom of England', 'British India'],
  },
  {
    key: 'france',
    nameKo: '프랑스',
    nameEn: 'France',
    period: '중세 ~ 현재',
    capital: '파리',
    region: 'europe',
    color: '#2563eb',
    summary: '절대왕정과 프랑스 대혁명, 나폴레옹 시대를 거치며 자유·평등·인권의 근대 정치 이념과 예술 문화를 전 세계에 전파했습니다.',
    notableFigures: ['샤를마뉴', '루이 14세', '나폴레옹 보나파르트', '샤를 드골'],
    aliases: ['France', 'French Empire', 'Frankish Empire', 'Kingdom of France', 'French West Africa'],
  },
  {
    key: 'spain',
    nameKo: '스페인 제국',
    nameEn: 'Spain',
    period: '1492 ~ 현재',
    capital: '마드리드',
    region: 'europe',
    color: '#facc15',
    summary: '콜럼버스의 항해 이후 아메리카 대륙에 거대한 식민 제국을 세우며 대항해 시대와 최초의 글로벌 무역망을 열었습니다.',
    notableFigures: ['이사벨라 1세', '펠리페 2세'],
    aliases: ['Spain', 'Spanish Empire', 'Castile', 'Viceroyalty of New Spain', 'Viceroyalty of Peru'],
  },
  {
    key: 'portugal',
    nameKo: '포르투갈',
    nameEn: 'Portugal',
    period: '1139 ~ 현재',
    capital: '리스본',
    region: 'europe',
    color: '#16a34a',
    summary: '아프리카 희망봉과 인도 항로를 최초로 개척하며 대항해 시대의 선봉에 섰던 해양 제국입니다.',
    notableFigures: ['엔히크 왕자', '바스쿠 다 가마'],
    aliases: ['Portugal', 'Portuguese Empire'],
  },
  {
    key: 'germany',
    nameKo: '독일',
    nameEn: 'Germany',
    period: '1871 ~ 현재',
    capital: '베를린',
    region: 'europe',
    color: '#64748b',
    summary: '프로이센 주도로 통일된 뒤 두 차례 세계대전과 분단의 비극을 겪었으나, 베를린 장벽 붕괴 후 유럽 연합의 핵심 경제국으로 거듭났습니다.',
    notableFigures: ['오토 폰 비스마르크', '알베르트 아인슈타인'],
    aliases: ['Germany', 'German Empire', 'Prussia', 'Nazi Germany', 'West Germany', 'East Germany'],
  },
  {
    key: 'russia',
    nameKo: '러시아 (러시아 제국 · 소련)',
    nameEn: 'Russia / USSR',
    period: '1547 ~ 현재',
    capital: '모스크바 · 상트페테르부르크',
    region: 'europe',
    color: '#10b981',
    summary: '모스크바 대공국에서 시베리아 태평양까지 영토를 확장한 유라시아 대제국이자, 20세기 소비에트 연방으로 냉전의 한 축을 이루었습니다.',
    notableFigures: ['표트르 대제', '예카테리나 대제', '레닌', '고르바초프'],
    aliases: ['Russian Empire', 'Russia', 'Russian Federation', 'USSR', 'Soviet Union', 'Muscovy', 'Tsardom of Russia'],
  },

  // === MIDDLE EAST & ISLAM ===
  {
    key: 'persia',
    nameKo: '페르시아 제국',
    nameEn: 'Persian Empire',
    period: 'BC 550 ~ AD 651',
    capital: '페르세폴리스 · 크테시폰',
    region: 'middle_east',
    color: '#a855f7',
    summary: '키루스 대제의 아케메네스 왕조부터 파르티아·사산 왕조까지 이어지며 관용 정책과 왕의 길, 찬란한 서아시아 문명을 이끌었습니다.',
    notableFigures: ['키루스 대제', '다리우스 1세'],
    aliases: ['Persian Empire', 'Achaemenid Empire', 'Parthian Empire', 'Sassanid Empire', 'Sasanian Empire', 'Persia', 'Safavid Empire', 'Iran'],
  },
  {
    key: 'egypt',
    nameKo: '이집트',
    nameEn: 'Egypt',
    period: 'BC 3100 ~ 현재',
    capital: '멤피스 · 테베 · 카이로',
    region: 'africa',
    color: '#eab308',
    summary: '나일강의 범람을 바탕으로 피라미드와 상형문자, 태양력을 발전시킨 인류 최고(最古) 문명 중 하나입니다.',
    notableFigures: ['쿠푸', '람세스 2세', '클레오파트라 7세'],
    aliases: ['Egypt', 'Ancient Egypt', 'Ptolemaic Empire', 'Mamluk Sultanate'],
  },
  {
    key: 'caliphate',
    nameKo: '이슬람 칼리파 제국',
    nameEn: 'Islamic Caliphate',
    period: '632 ~ 1258',
    capital: '다마스쿠스 · 바그다드',
    region: 'middle_east',
    color: '#059669',
    summary: '우마이야·아바스 왕조 시대에 스페인에서 인도까지 아우르며 수학·천문학·의학의 이슬람 황금기를 꽃피웠습니다.',
    notableFigures: ['아부 바크르', '하룬 알라시드', '알콰리즈미'],
    aliases: ['Umayyad Caliphate', 'Abbasid Caliphate', 'Fatimid Caliphate', 'Rashidun Caliphate'],
  },
  {
    key: 'ottoman',
    nameKo: '오스만 제국',
    nameEn: 'Ottoman Empire',
    period: '1299 ~ 1922',
    capital: '이스탄불(콘스탄티노폴리스)',
    region: 'middle_east',
    color: '#14b8a6',
    summary: '1453년 비잔틴 제국을 멸망시키고 동유럽·서아시아·북아프리카 3개 대륙을 600년간 지배한 이슬람권 최강 대제국입니다.',
    notableFigures: ['메흐메트 2세', '쉴레이만 대제'],
    aliases: ['Ottoman Empire', 'Turkey'],
  },

  // === SOUTH ASIA ===
  {
    key: 'india',
    nameKo: '인도 (마우리아 · 굽타 · 무굴 · 현대)',
    nameEn: 'India',
    period: 'BC 2600 ~ 현재',
    capital: '파탈리푸트라 · 델리',
    region: 'south_asia',
    color: '#f97316',
    summary: '인더스 문명, 불교와 힌두교, 숫자 0의 발명, 타지마할을 세운 무굴 제국을 거쳐 오늘날 세계 최대 인구의 민주·IT 대국이 되었습니다.',
    notableFigures: ['아소카 대왕', '악바르 대제', '마하트마 간디'],
    aliases: ['India', 'Maurya Empire', 'Mauryan Empire', 'Gupta Empire', 'Mughal Empire', 'Delhi Sultanate'],
  },

  // === AMERICAS ===
  {
    key: 'usa',
    nameKo: '미국 (미합중국)',
    nameEn: 'United States',
    period: '1776 ~ 현재',
    capital: '워싱턴 D.C.',
    region: 'americas',
    color: '#3b82f6',
    summary: '독립선언과 성문헌법으로 출범한 뒤 20세기 두 차례 세계대전과 우주 경쟁, 인터넷·AI 혁명을 선도한 글로벌 초강대국입니다.',
    notableFigures: ['조지 워싱턴', '에이브러햄 링컨', '프랭클린 루스벨트', '마틴 루서 킹'],
    aliases: ['United States', 'United States of America', 'USA'],
  },
  {
    key: 'aztec_maya_inca',
    nameKo: '아메리카 고대 제국 (마야·아즈텍·잉카)',
    nameEn: 'Mesoamerican & Andean Civilizations',
    period: 'BC 1500 ~ AD 1572',
    capital: '테노치티틀란 · 쿠스코',
    region: 'americas',
    color: '#84cc16',
    summary: '정교한 천문 달력과 피라미드, 마추픽추 석조 건축과 안데스 도로망을 구축한 독자적인 아메리카 대륙 문명입니다.',
    aliases: ['Aztec Empire', 'Inca Empire', 'Maya city-states', 'Mayas', 'Maya chiefdoms and states', 'Teotihuacan'],
  },
];

// Direct Korean translation table for frequent world polity names
const NAME_KO_MAP: Record<string, string> = {
  'United States': '미국',
  'United States of America': '미국',
  'United Kingdom': '영국',
  'Great Britain': '그레이트브리튼 (영국)',
  'British Empire': '대영제국',
  'France': '프랑스',
  'French Empire': '프랑스 제국',
  'Germany': '독일',
  'German Empire': '독일 제국',
  'Prussia': '프로이센',
  'Spain': '스페인',
  'Portugal': '포르투갈',
  'Italy': '이탈리아',
  'Netherlands': '네덜란드',
  'Belgium': '벨기에',
  'Switzerland': '스위스',
  'Swiss Confederation': '스위스 연방',
  'Austria': '오스트리아',
  'Austria-Hungary': '오스트리아-헝가리 제국',
  'Poland': '폴란드',
  'Poland-Lithuania': '폴란드-리투아니아 연방',
  'Sweden': '스웨덴',
  'Norway': '노르웨이',
  'Denmark': '덴마크',
  'Denmark-Norway': '덴마크-노르웨이',
  'Finland': '핀란드',
  'Iceland': '아이슬란드',
  'Ireland': '아일랜드',
  'Scotland': '스코틀랜드',
  'Greece': '그리스',
  'Greek city-states': '그리스 도시국가(폴리스)',
  'Roman Empire': '로마 제국',
  'Roman Republic': '로마 공화국',
  'Western Roman Empire': '서로마 제국',
  'Eastern Roman Empire': '동로마 제국',
  'Byzantine Empire': '비잔틴 제국',
  'Holy Roman Empire': '신성 로마 제국',
  'Papal States': '교황령',
  'Venice': '베네치아 공화국',
  'Hungary': '헝가리',
  'Romania': '루마니아',
  'Bulgaria': '불가리아',
  'Serbia': '세르비아',
  'Ukraine': '우크라이나',
  'Russia': '러시아',
  'Russian Empire': '러시아 제국',
  'Russian Federation': '러시아 연방',
  'USSR': '소비에트 연방 (소련)',
  'Soviet Union': '소비에트 연방 (소련)',
  'Ottoman Empire': '오스만 제국',
  'Turkey': '튀르키예 (터키)',
  'Persia': '페르시아',
  'Iran': '이란',
  'Iraq': '이라크',
  'Syria': '시리아',
  'Saudi Arabia': '사우디아라비아',
  'Yemen': '예멘',
  'Oman': '오만',
  'Egypt': '이집트',
  'Morocco': '모로코',
  'Algeria': '알제리',
  'Tunisia': '튀니지',
  'Libya': '리비아',
  'Ethiopia': '에티오피아',
  'Sudan': '수단',
  'Nigeria': '나이지리아',
  'South Africa': '남아프리카공화국',
  'Mali': '말리 제국',
  'Songhai': '송가이 제국',
  'Ghana': '가나',
  'Empire of Ghana': '가나 제국',
  'Axum': '악숨 왕국',
  'Congo': '콩고',
  'Kenya': '케냐',
  'Madagascar': '마다가스카르',
  'China': '중국',
  'Han Empire': '한나라',
  'Han': '한나라',
  'Tang Empire': '당나라',
  'Song': '송나라',
  'Ming Chinese Empire': '명나라',
  'Manchu Empire': '청나라 (만주 제국)',
  'Mongol Empire': '몽골 제국',
  'Great Khanate': '원나라 (몽골 대칸국)',
  'Mongolia': '몽골',
  'Tibet': '티베트',
  'Taiwan': '대만',
  'Hong Kong': '홍콩',
  'Japan': '일본',
  'Empire of Japan': '일본 제국',
  'Imperial Japan': '일본 제국',
  'Imperial Japan (Fujiwara)': '일본 (헤이안 시대)',
  'Shogun Japan (Kamakura)': '일본 (가마쿠라 막부)',
  'Japan (Muromachi Shogunate)': '일본 (무로마치 막부)',
  'Japan (Warring States)': '일본 (전국시대)',
  'Ming Empire': '명나라',
  'Qing Empire': '청나라',
  'Goryeo': '고려',
  'Joseon': '조선',
  'Korean Empire': '대한제국',
  'Liao': '요나라 (거란)',
  'Jin Dynasty': '금나라 (여진)',
  'Iroquois': '이로쿼이 연맹',
  'Aztec Empire': '아즈텍 제국',
  'Inca Empire': '잉카 제국',
  'Maya city-states': '마야 도시국가',
  'Mayas': '마야 문명',
  'Viceroyalty of Peru': '페루 부왕령',
  'Viceroyalty of New Granada': '누에바그라나다 부왕령',
  'Mughal Empire': '무굴 제국',
  'Delhi Sultanate': '델리 술탄국',
  'Maurya Empire': '마우리아 제국',
  'Gupta Empire': '굽타 제국',
  'Achaemenid Empire': '아케메네스 페르시아',
  'Macedonian Empire': '알렉산드로스 제국',
  'Umayyad Caliphate': '우마이야 칼리파',
  'Abbasid Caliphate': '아바스 칼리파',
  'Seljuk Empire': '셀주크 제국',
  'Mamluk Sultanate': '맘루크 술탄국',
  'Frankish Empire': '프랑크 제국',
  'Kingdom of France': '프랑스 왕국',
  'Kingdom of England': '잉글랜드 왕국',
  'Kievan Rus': '키예프 루스',
  'Muscovy': '모스크바 대공국',
  'Tsardom of Russia': '러시아 차르국',
  'Ilkhanate': '일 칸국 (몽골)',
  'Chagatai Khanate': '차가타이 칸국 (몽골)',
  'Golden Horde': '킵차크 칸국 (몽골)',
  'Khanate of the Golden Horde': '킵차크 칸국 (몽골)',
  'Timurid Empire': '티무르 제국',
  'Dutch Republic': '네덜란드 공화국',
  'British India': '영국령 인도',
  'French Indochina': '프랑스령 인도차이나',
  'French West Africa': '프랑스령 서아프리카',
  'Belgian Congo': '벨기에령 콩고',
  'Union of South Africa': '남아프리카 연방',
  'Nazi Germany': '나치 독일',
  'West Germany': '서독',
  'East Germany': '동독',
  'Japan (USA)': '일본 (미 군정기)',
  'Koguryo': '고구려',
  'Paekche': '백제',
  'Silla': '신라',
  'Gaya': '가야',
  'Parhae': '발해',
  'Korea, Republic of': '대한민국',
  "Korea, Democratic People's Republic of": '북한 (조선민주주의인민공화국)',
  'Korea (USA)': '남한 (미 군정기)',
  'Korea (USSR)': '북한 (소련 군정기)',
  'India': '인도',
  'Pakistan': '파키스탄',
  'Bangladesh': '방글라데시',
  'Afghanistan': '아프가니스탄',
  'Nepal': '네팔',
  'Bhutan': '부탄',
  'Ceylon': '실론 (스리랑카)',
  'Sri Lanka': '스리랑카',
  'Burma': '미얀마 (버마)',
  'Thailand': '태국',
  'Ayutthaya': '아유타야 왕국',
  'Rattanakosin Kingdom': '라타나코신 왕국 (태국)',
  'Cambodia': '캄보디아',
  'Khmer Empire': '크메르 제국',
  'Laos': '라오스',
  'Vietnam': '베트남',
  'Đại Việt': '대월 (베트남)',
  'Champa': '참파 왕국',
  'Malaysia': '말레이시아',
  'Malaya': '말라야',
  'Indonesia': '인도네시아',
  'Dutch East Indies': '네덜란드령 동인도',
  'Srivijaya Empire': '스리위자야 제국',
  'Philippines': '필리핀',
  'Australia': '호주',
  'New Zealand': '뉴질랜드',
  'Canada': '캐나다',
  'Mexico': '멕시코',
  'Viceroyalty of New Spain': '누에바에스파냐 부왕령',
  'Brazil': '브라질',
  'Argentina': '아르헨티나',
  'Chile': '칠레',
  'Peru': '페루',
  'Colombia': '콜롬비아',
  'Venezuela': '베네수엘라',
  'Cuba': '쿠바',
  'Greenland': '그린란드',
  'Kazakhstan': '카자흐스탄',
  'Uzbekistan': '우즈베키스탄',
  'Georgia': '조지아',
  'Armenia': '아르메니아',
  'Israel': '이스라엘',
  'Jordan': '요르단',
  'Hunnic Empire': '훈 제국',
  'Ruanruan': '유연',
  'Sixteen Kingdoms': '오호십육국',
  'Jin': '진나라 (동진)',
  'Northern Liang': '북량',
  'Ainu': '아이누',
  'Suren Kingdom': '수렌 왕국',
  'Kushan Empire': '쿠샨 제국',
  'Kushan Principalities': '쿠샨 제후국',
  'Parthian Empire': '파르티아 제국',
  'Sassanid Empire': '사산 왕조 페르시아',
  'Sasanian Empire': '사산 왕조 페르시아',
  'Safavid Empire': '사파비 페르시아',
  'Seleucid Empire': '셀레우코스 제국',
  'Ptolemaic Empire': '프톨레마이오스 이집트',
  'Carthage': '카르타고',
  'Xiongnu': '흉노 제국',
  'Xiongnu Empire': '흉노 제국',
  'Gokturks': '돌궐 제국',
  'Khoisan': '코이산 족',
};

const ALIAS_TO_LORE = new Map<string, PolityInfo>();
for (const p of POLITY_LORE) {
  for (const a of p.aliases) {
    ALIAS_TO_LORE.set(a.toLowerCase(), p);
  }
}

interface ResolvedPolity {
  nameKo: string;
  nameEn: string;
  info: PolityInfo | null;
  color: string;
  isRecognizedState: boolean;
}

/**
 * 설명 카드가 맞는 기간. 같은 이름이 후대에도 쓰이므로(튀르키예·이란·북마케도니아)
 * 기간을 벗어나면 이름만 보여 주고 옛 왕조의 설명은 붙이지 않는다.
 */
const LORE_YEARS: Record<string, [number, number]> = {
  gojoseon: [-2333, -108],
  goguryeo: [-37, 668],
  baekje: [-18, 660],
  silla: [-57, 935],
  balhae: [698, 926],
  goryeo: [918, 1392],
  joseon: [1392, 1897],
  korean_empire: [1897, 1910],
  south_korea: [1945, 9999],
  north_korea: [1945, 9999],
  han: [-206, 220],
  tang: [618, 907],
  song: [960, 1279],
  mongol: [1206, 1502],
  ming: [1368, 1644],
  qing: [1616, 1912],
  china: [1949, 9999],
  roman: [-509, 480],
  macedon: [-336, -300],
  ottoman: [1299, 1922],
  persia: [-550, 651],
  uk: [1707, 9999],
  spain: [1479, 9999],
  germany: [1701, 9999],
  russia: [1547, 9999],
};

const loreByKey = (key: string): PolityInfo | null => POLITY_LORE.find((p) => p.key === key) || null;

function loreForYear(info: PolityInfo | null, year: number): PolityInfo | null {
  if (!info) return null;
  const range = LORE_YEARS[info.key];
  return !range || (year >= range[0] && year <= range[1]) ? info : null;
}

const JAPAN_RULE_KO = '일제강점기 한반도';

/**
 * 국경 스냅숏은 수십 년에서 수백 년 간격이라, 그 사이에 바뀐 나라는 연도로 이름을 고친다.
 * 반환값: [한국어 이름, 설명 카드 key]
 */
function nameChangedByYear(lower: string, year: number): [string, string?] | null {
  switch (lower) {
    case 'korea':
    case 'koreans':
    case 'paleo-koreans':
    case 'gojoseon':
      return year < -108 ? ['고조선', 'gojoseon'] : ['한사군과 여러 나라'];
    case 'koguryo':
      return year >= 668 ? ['옛 고구려 땅 (당 안동도호부)'] : null;
    case 'paekche':
      return year >= 660 ? ['옛 백제 땅 (당 웅진도독부)'] : null;
    case 'silla':
      if (year >= 900) return ['후삼국 (신라·후백제·후고구려)', 'silla'];
      return year >= 676 ? ['통일신라', 'silla'] : null;
    case 'parhae':
    case 'balhae':
      return year >= 926 ? ['거란 (요나라)'] : null;
    case 'goryeo':
      return year >= 1392 ? ['조선', 'joseon'] : null;
    case 'joseon':
      return year >= 1897 ? ['대한제국', 'korean_empire'] : null;
    case 'korean empire':
      return year >= 1910 ? [JAPAN_RULE_KO] : null;
    case 'korea (japanese rule)':
      return [JAPAN_RULE_KO];
    case 'korea (usa)':
      return year >= 1948 ? ['대한민국', 'south_korea'] : null;
    case 'korea (ussr)':
      return year >= 1948 ? ['북한 (조선민주주의인민공화국)', 'north_korea'] : null;
    case 'japan (usa)':
      return year >= 1952 ? ['일본', 'japan'] : null;
    case 'germany (soviet)':
      return year >= 1949 ? ['동독', 'germany'] : null;
    case 'germany (uk)':
    case 'germany (usa)':
    case 'germany (france)':
      return year >= 1949 ? ['서독', 'germany'] : null;
    case 'jin':
      return year < 317 ? ['진(晉)나라 (서진)'] : ['진(晉)나라 (동진)'];
    case 'sui empire':
      return year >= 618 ? ['당나라', 'tang'] : null;
    case 'tang empire':
      if (year >= 960) return ['송나라', 'song'];
      return year >= 907 ? ['오대십국 (중국)'] : null;
    case 'yamato':
      return year >= 794 ? ['일본 (헤이안 시대)', 'japan'] : null;
    case 'sasanian empire':
    case 'sasanian dependencies':
      return year >= 651 ? ['이슬람 칼리파 제국 (옛 사산 페르시아)', 'caliphate'] : null;
    case 'liao':
      if (year >= 1234) return ['몽골 제국', 'mongol'];
      return year >= 1125 ? ['금나라 (여진)'] : null;
    case 'song empire':
      return year >= 1127 ? ['남송', 'song'] : null;
    case 'manchu empire':
    case 'qing empire':
      return year >= 1912 ? ['중화민국 (중국)'] : null;
    case 'manchuria':
      if (year >= 1949) return ['중국 (만주)', 'china'];
      if (year >= 1945) return ['만주'];
      return year >= 1932 ? ['만주국 (일본의 괴뢰국)'] : ['중화민국 (만주)'];
    case 'china':
      return year < 1949 ? ['중화민국 (중국)'] : null;
    case 'zaire':
      return [year < 1960 ? '벨기에령 콩고' : year >= 1971 && year < 1997 ? '자이르' : '콩고민주공화국'];
    case 'macedonia':
      return year > 1900 ? ['북마케도니아'] : null;
    case 'mali':
      return year > 1900 ? ['말리'] : null;
    default:
      return null;
  }
}

/** 지도 원본의 영문 이름과 연도로 한국어 이름, 설명 카드, 색을 정한다 */
export function resolvePolityDisplay(rawName: string | null | undefined, year: number): ResolvedPolity {
  const clean = (rawName || '').trim();
  if (!clean) {
    return { nameKo: '해양 · 공해', nameEn: 'Ocean', info: null, color: '#1e293b', isRecognizedState: false };
  }

  const lower = clean.toLowerCase();
  const aliasLore = ALIAS_TO_LORE.get(lower) || null;
  const recognized = (nameKo: string, info: PolityInfo | null, color?: string): ResolvedPolity => ({
    nameKo,
    nameEn: clean,
    info: loreForYear(info, year),
    color: color ?? info?.color ?? hashPolityColor(clean),
    isRecognizedState: true,
  });

  const changed = nameChangedByYear(lower, year);
  if (changed) {
    const [nameKo, key] = changed;
    // 일제강점기는 일본 본토와 같은 색이라야 식민 지배가 지도에서 읽힌다
    if (nameKo === JAPAN_RULE_KO) return recognized(nameKo, null, loreByKey('japan')?.color);
    return recognized(nameKo, key ? loreByKey(key) : null);
  }

  const translate = (n: string) => POLITY_NAME_KO.get(n.toLowerCase()) ?? NAME_KO_MAP[n];
  const nameKo = translate(clean) ?? translateOwnedName(clean, translate);
  if (nameKo) return recognized(nameKo, aliasLore);
  if (aliasLore) return recognized(aliasLore.nameKo, aliasLore);

  // 원본에 이름 대신 기호나 번호만 적힌 곳
  if (/^[?\d]+$|^unclaimed$/i.test(clean)) {
    return { nameKo: '기록이 분명하지 않은 지역', nameEn: clean, info: null, color: '#243247', isRecognizedState: false };
  }

  // 사전에 없는 이름은 작은 부족·문화권뿐이다. 지도에서는 흐리게만 칠한다
  return {
    nameKo: `${clean} (지역 부족·토착 권역)`,
    nameEn: clean,
    info: null,
    color: '#243247',
    isRecognizedState: false,
  };
}

// Curated harmonious dark-atlas palette (vivid yet classy against deep navy ocean)
const ATLAS_PALETTE = [
  '#38bdf8', '#f59e0b', '#10b981', '#a855f7', '#fb7185',
  '#22d3ee', '#eab308', '#34d399', '#818cf8', '#f97316',
  '#ec4899', '#14b8a6', '#60a5fa', '#c084fc', '#fbbf24',
  '#4ade80', '#f472b6', '#2dd4bf', '#93c5fd', '#fca5a5',
];

export function hashPolityColor(name: string): string {
  // Subtle muted tone for prehistoric hunter-gatherer regions so empires pop
  const lower = name.toLowerCase();
  if (
    lower.includes('hunter') ||
    lower.includes('gatherer') ||
    lower.includes('culture') ||
    lower.includes('nomad') ||
    lower.includes('farmer') ||
    lower.includes('foraging') ||
    lower.includes('peoples')
  ) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    const muted = ['#334155', '#3b4a5e', '#2f4550', '#3f4e4f', '#3c415c', '#404258'];
    return muted[h % muted.length];
  }

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return ATLAS_PALETTE[hash % ATLAS_PALETTE.length];
}
