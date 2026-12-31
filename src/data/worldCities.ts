import type { WorldCity } from '../types/history';

/**
 * Progressive zoom-in city & capital layer:
 * As users zoom in (2.5x -> 5x -> 8x+), historical capitals and major Korean/world cities
 * fade in crisply so zooming reveals ever finer geographic detail!
 */
export const WORLD_CITIES: WorldCity[] = [
  // === 한반도 주요 역사 도시 (확대 시 정밀 표시) ===
  { nameKo: '서울(한양)', nameEn: 'Seoul', lat: 37.5665, lng: 126.978, region: 'korea', minZoom: 2.6, isKorea: true },
  { nameKo: '평양', nameEn: 'Pyongyang', lat: 39.0392, lng: 125.7625, region: 'korea', minZoom: 3.8, isKorea: true },
  { nameKo: '경주(서라벌)', nameEn: 'Gyeongju', lat: 35.8562, lng: 129.2247, region: 'korea', minZoom: 4.8, isKorea: true },
  { nameKo: '부산', nameEn: 'Busan', lat: 35.1796, lng: 129.0756, region: 'korea', minZoom: 4.5, isKorea: true },
  { nameKo: '개성(개경)', nameEn: 'Kaesong', lat: 37.9704, lng: 126.5544, region: 'korea', minZoom: 5.5, isKorea: true },
  { nameKo: '인천', nameEn: 'Incheon', lat: 37.4563, lng: 126.7052, region: 'korea', minZoom: 6.2, isKorea: true },
  { nameKo: '광주', nameEn: 'Gwangju', lat: 35.1595, lng: 126.8526, region: 'korea', minZoom: 5.2, isKorea: true },
  { nameKo: '공주·부여(백제)', nameEn: 'Gongju/Buyeo', lat: 36.35, lng: 127.0, region: 'korea', minZoom: 6.2, isKorea: true },
  { nameKo: '김해(가야)', nameEn: 'Gimhae', lat: 35.2285, lng: 128.8894, region: 'korea', minZoom: 6.5, isKorea: true },
  { nameKo: '제주', nameEn: 'Jeju', lat: 33.4996, lng: 126.5312, region: 'korea', minZoom: 5.2, isKorea: true },
  { nameKo: '독도', nameEn: 'Dokdo', lat: 37.2429, lng: 131.867, region: 'korea', minZoom: 5.5, isKorea: true },
  { nameKo: '국내성(집안)', nameEn: 'Gungnae', lat: 41.12, lng: 126.19, region: 'korea', minZoom: 5.8, isKorea: true },

  // === 동아시아 ===
  { nameKo: '베이징', nameEn: 'Beijing', lat: 39.9042, lng: 116.4074, region: 'east_asia', minZoom: 2.2 },
  { nameKo: '시안(장안)', nameEn: "Xi'an", lat: 34.3416, lng: 108.9398, region: 'east_asia', minZoom: 3.2 },
  { nameKo: '난징', nameEn: 'Nanjing', lat: 32.0603, lng: 118.7969, region: 'east_asia', minZoom: 4.0 },
  { nameKo: '상하이', nameEn: 'Shanghai', lat: 31.2304, lng: 121.4737, region: 'east_asia', minZoom: 3.4 },
  { nameKo: '도쿄(에도)', nameEn: 'Tokyo', lat: 35.6762, lng: 139.6503, region: 'east_asia', minZoom: 2.4 },
  { nameKo: '교토', nameEn: 'Kyoto', lat: 35.0116, lng: 135.7681, region: 'east_asia', minZoom: 4.5 },
  { nameKo: '카라코룸', nameEn: 'Karakorum', lat: 47.2, lng: 102.84, region: 'east_asia', minZoom: 4.2 },

  // === 유럽 ===
  { nameKo: '로마', nameEn: 'Rome', lat: 41.9028, lng: 12.4964, region: 'europe', minZoom: 2.2 },
  { nameKo: '아테네', nameEn: 'Athens', lat: 37.9838, lng: 23.7275, region: 'europe', minZoom: 3.0 },
  { nameKo: '파리', nameEn: 'Paris', lat: 48.8566, lng: 2.3522, region: 'europe', minZoom: 2.3 },
  { nameKo: '런던', nameEn: 'London', lat: 51.5074, lng: -0.1278, region: 'europe', minZoom: 2.3 },
  { nameKo: '베를린', nameEn: 'Berlin', lat: 52.52, lng: 13.405, region: 'europe', minZoom: 2.8 },
  { nameKo: '빈', nameEn: 'Vienna', lat: 48.2082, lng: 16.3738, region: 'europe', minZoom: 3.8 },
  { nameKo: '마드리드', nameEn: 'Madrid', lat: 40.4168, lng: -3.7038, region: 'europe', minZoom: 3.2 },
  { nameKo: '리스본', nameEn: 'Lisbon', lat: 38.7223, lng: -9.1393, region: 'europe', minZoom: 4.2 },
  { nameKo: '모스크바', nameEn: 'Moscow', lat: 55.7558, lng: 37.6173, region: 'europe', minZoom: 2.2 },
  { nameKo: '키이우', nameEn: 'Kyiv', lat: 50.4501, lng: 30.5234, region: 'europe', minZoom: 3.8 },

  // === 중동 · 아프리카 ===
  { nameKo: '이스탄불(콘스탄티노폴리스)', nameEn: 'Istanbul', lat: 41.0082, lng: 28.9784, region: 'middle_east', minZoom: 2.4 },
  { nameKo: '예루살렘', nameEn: 'Jerusalem', lat: 31.7683, lng: 35.2137, region: 'middle_east', minZoom: 2.8 },
  { nameKo: '바그다드(바빌론)', nameEn: 'Baghdad', lat: 33.3152, lng: 44.3661, region: 'middle_east', minZoom: 2.6 },
  { nameKo: '메카', nameEn: 'Mecca', lat: 21.4225, lng: 39.8262, region: 'middle_east', minZoom: 3.4 },
  { nameKo: '카이로(멤피스)', nameEn: 'Cairo', lat: 30.0444, lng: 31.2357, region: 'africa', minZoom: 2.3 },
  { nameKo: '카르타고(튀니스)', nameEn: 'Carthage', lat: 36.8529, lng: 10.3233, region: 'africa', minZoom: 4.0 },
  { nameKo: '팀북투', nameEn: 'Timbuktu', lat: 16.7666, lng: -3.0026, region: 'africa', minZoom: 3.6 },
  { nameKo: '케이프타운', nameEn: 'Cape Town', lat: -33.9249, lng: 18.4241, region: 'africa', minZoom: 3.0 },

  // === 남아시아 · 동남아 ===
  { nameKo: '델리', nameEn: 'Delhi', lat: 28.6139, lng: 77.209, region: 'south_asia', minZoom: 2.2 },
  { nameKo: '모헨조다로', nameEn: 'Mohenjo-daro', lat: 27.324, lng: 68.135, region: 'south_asia', minZoom: 4.2 },
  { nameKo: '앙코르', nameEn: 'Angkor', lat: 13.4125, lng: 103.867, region: 'south_asia', minZoom: 3.8 },

  // === 아메리카 · 오세아니아 ===
  { nameKo: '워싱턴 D.C.', nameEn: 'Washington, D.C.', lat: 38.9072, lng: -77.0369, region: 'americas', minZoom: 2.6 },
  { nameKo: '뉴욕', nameEn: 'New York', lat: 40.7128, lng: -74.006, region: 'americas', minZoom: 2.1 },
  { nameKo: '샌프란시스코', nameEn: 'San Francisco', lat: 37.7749, lng: -122.4194, region: 'americas', minZoom: 3.2 },
  { nameKo: '멕시코시티(테노치티틀란)', nameEn: 'Mexico City', lat: 19.4326, lng: -99.1332, region: 'americas', minZoom: 2.6 },
  { nameKo: '쿠스코(잉카)', nameEn: 'Cusco', lat: -13.5319, lng: -71.9675, region: 'americas', minZoom: 3.2 },
  { nameKo: '시드니', nameEn: 'Sydney', lat: -33.8688, lng: 151.2093, region: 'oceania', minZoom: 2.8 },
];
