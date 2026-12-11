import type { AreaOptionDto, CityGroupDto, SubareaOptionDto } from '../types/dto.js';

export interface CityGeoMeta {
  readonly code: string;
  readonly name: string;
  readonly region591: string;
  readonly rakuyaCity: string;
  readonly sinyiSlug: string;
  readonly lat: number;
  readonly lng: number;
  readonly defaultZoom: number;
}

export interface DistrictGeoRecord extends AreaOptionDto {
  readonly cityCode: string;
  readonly section591?: string;
}

export interface ResolvedLocationDto {
  readonly cityCode: string;
  readonly cityName: string;
  readonly postCode: string;
  readonly districtName: string;
  readonly scope: 'district' | 'city';
  readonly lat: number;
  readonly lng: number;
  readonly distanceKm: number;
}

export const TAIWAN_CITY_META: Readonly<Record<string, CityGeoMeta>> = {
  A: { code: 'A', name: '台北市', region591: '1', rakuyaCity: '0', sinyiSlug: 'Taipei-city', lat: 25.033, lng: 121.5654, defaultZoom: 13 },
  C: { code: 'C', name: '基隆市', region591: '2', rakuyaCity: '1', sinyiSlug: 'Keelung-city', lat: 25.1276, lng: 121.7392, defaultZoom: 13 },
  F: { code: 'F', name: '新北市', region591: '3', rakuyaCity: '2', sinyiSlug: 'NewTaipei-city', lat: 25.0438, lng: 121.4514, defaultZoom: 13 },
  O: { code: 'O', name: '新竹市', region591: '4', rakuyaCity: '5', sinyiSlug: 'Hsinchu-city', lat: 24.8066, lng: 120.9686, defaultZoom: 13 },
  J: { code: 'J', name: '新竹縣', region591: '5', rakuyaCity: '6', sinyiSlug: 'Hsinchu-county', lat: 24.8269, lng: 121.0129, defaultZoom: 12 },
  H: { code: 'H', name: '桃園市', region591: '6', rakuyaCity: '4', sinyiSlug: 'Taoyuan-city', lat: 24.9936, lng: 121.301, defaultZoom: 12 },
  K: { code: 'K', name: '苗栗縣', region591: '7', rakuyaCity: '7', sinyiSlug: 'Miaoli-county', lat: 24.6865, lng: 120.892, defaultZoom: 12 },
  B: { code: 'B', name: '台中市', region591: '8', rakuyaCity: '8', sinyiSlug: 'Taichung-city', lat: 24.1618, lng: 120.665, defaultZoom: 12 },
  N: { code: 'N', name: '彰化縣', region591: '10', rakuyaCity: '10', sinyiSlug: 'Changhua-county', lat: 24.0518, lng: 120.541, defaultZoom: 12 },
  M: { code: 'M', name: '南投縣', region591: '11', rakuyaCity: '11', sinyiSlug: 'Nantou-county', lat: 23.961, lng: 120.686, defaultZoom: 12 },
  I: { code: 'I', name: '嘉義市', region591: '12', rakuyaCity: '12', sinyiSlug: 'Chiayi-city', lat: 23.48, lng: 120.4491, defaultZoom: 13 },
  Q: { code: 'Q', name: '嘉義縣', region591: '13', rakuyaCity: '13', sinyiSlug: 'Chiayi-county', lat: 23.4589, lng: 120.3266, defaultZoom: 12 },
  P: { code: 'P', name: '雲林縣', region591: '14', rakuyaCity: '14', sinyiSlug: 'Yunlin-county', lat: 23.7092, lng: 120.5434, defaultZoom: 12 },
  D: { code: 'D', name: '台南市', region591: '15', rakuyaCity: '15', sinyiSlug: 'Tainan-city', lat: 22.9997, lng: 120.227, defaultZoom: 12 },
  E: { code: 'E', name: '高雄市', region591: '17', rakuyaCity: '17', sinyiSlug: 'Kaohsiung-city', lat: 22.639, lng: 120.3025, defaultZoom: 12 },
  T: { code: 'T', name: '屏東縣', region591: '19', rakuyaCity: '19', sinyiSlug: 'Pingtung-county', lat: 22.6714, lng: 120.4879, defaultZoom: 12 },
  G: { code: 'G', name: '宜蘭縣', region591: '21', rakuyaCity: '21', sinyiSlug: 'Yilan-county', lat: 24.757, lng: 121.753, defaultZoom: 12 },
  U: { code: 'U', name: '花蓮縣', region591: '23', rakuyaCity: '23', sinyiSlug: 'Hualien-county', lat: 23.9872, lng: 121.6016, defaultZoom: 12 },
  V: { code: 'V', name: '台東縣', region591: '22', rakuyaCity: '22', sinyiSlug: 'Taitung-county', lat: 22.7583, lng: 121.1444, defaultZoom: 12 },
};

export const TAIWAN_CITY_GROUPS: readonly CityGroupDto[] = [
  {
    part: '北部',
    cities: [
      { name: '台北市', code: 'A', available: true },
      { name: '新北市', code: 'F', available: true },
      { name: '基隆市', code: 'C', available: true },
      { name: '桃園市', code: 'H', available: true },
      { name: '新竹市', code: 'O', available: true },
      { name: '新竹縣', code: 'J', available: true },
      { name: '苗栗縣', code: 'K', available: true },
    ],
  },
  {
    part: '中部',
    cities: [
      { name: '台中市', code: 'B', available: true },
      { name: '彰化縣', code: 'N', available: true },
      { name: '南投縣', code: 'M', available: true },
      { name: '雲林縣', code: 'P', available: true },
    ],
  },
  {
    part: '南部',
    cities: [
      { name: '嘉義市', code: 'I', available: true },
      { name: '嘉義縣', code: 'Q', available: true },
      { name: '台南市', code: 'D', available: true },
      { name: '高雄市', code: 'E', available: true },
      { name: '屏東縣', code: 'T', available: true },
    ],
  },
  {
    part: '東部',
    cities: [
      { name: '宜蘭縣', code: 'G', available: true },
      { name: '花蓮縣', code: 'U', available: true },
      { name: '台東縣', code: 'V', available: true },
    ],
  },
];

// All section591 IDs empirically verified against sale.591.com.tw SSR responses.
export const TAIWAN_DISTRICTS: readonly DistrictGeoRecord[] = [
  // 台北市 (A, regionid=1)
  { cityCode: 'A', name: '中正區', postCode: '100', lat: 25.0324, lng: 121.5183, section591: '1' },
  { cityCode: 'A', name: '大同區', postCode: '103', lat: 25.0634, lng: 121.5133, section591: '2' },
  { cityCode: 'A', name: '中山區', postCode: '104', lat: 25.0692, lng: 121.5382, section591: '3' },
  { cityCode: 'A', name: '松山區', postCode: '105', lat: 25.058, lng: 121.5582, section591: '4' },
  { cityCode: 'A', name: '大安區', postCode: '106', lat: 25.0264, lng: 121.5436, section591: '5' },
  { cityCode: 'A', name: '萬華區', postCode: '108', lat: 25.0295, lng: 121.4979, section591: '6' },
  { cityCode: 'A', name: '信義區', postCode: '110', lat: 25.0306, lng: 121.572, section591: '7' },
  { cityCode: 'A', name: '士林區', postCode: '111', lat: 25.0928, lng: 121.525, section591: '8' },
  { cityCode: 'A', name: '北投區', postCode: '112', lat: 25.1324, lng: 121.503, section591: '9' },
  { cityCode: 'A', name: '內湖區', postCode: '114', lat: 25.0794, lng: 121.5909, section591: '10' },
  { cityCode: 'A', name: '南港區', postCode: '115', lat: 25.0445, lng: 121.6114, section591: '11' },
  { cityCode: 'A', name: '文山區', postCode: '116', lat: 24.9898, lng: 121.5705, section591: '12' },

  // 基隆市 (C, regionid=2)
  { cityCode: 'C', name: '仁愛區', postCode: '200', lat: 25.1282, lng: 121.7418, section591: '13' },
  { cityCode: 'C', name: '信義區', postCode: '201', lat: 25.1292, lng: 121.7664, section591: '14' },
  { cityCode: 'C', name: '中正區', postCode: '202', lat: 25.1444, lng: 121.7712, section591: '15' },
  { cityCode: 'C', name: '中山區', postCode: '203', lat: 25.1489, lng: 121.7346, section591: '16' },
  { cityCode: 'C', name: '安樂區', postCode: '204', lat: 25.1361, lng: 121.7142, section591: '17' },
  { cityCode: 'C', name: '暖暖區', postCode: '205', lat: 25.0987, lng: 121.7372, section591: '18' },
  { cityCode: 'C', name: '七堵區', postCode: '206', lat: 25.1066, lng: 121.7031, section591: '19' },

  // 新北市 (F, regionid=3)
  { cityCode: 'F', name: '新莊區', postCode: '242', lat: 25.0438, lng: 121.4514, section591: '44' },
  { cityCode: 'F', name: '板橋區', postCode: '220', lat: 25.0112, lng: 121.459, section591: '26' },
  { cityCode: 'F', name: '三重區', postCode: '241', lat: 25.0615, lng: 121.4881, section591: '43' },
  { cityCode: 'F', name: '中和區', postCode: '235', lat: 24.9994, lng: 121.4988, section591: '38' },
  { cityCode: 'F', name: '永和區', postCode: '234', lat: 25.0079, lng: 121.5159, section591: '37' },
  { cityCode: 'F', name: '新店區', postCode: '231', lat: 24.9675, lng: 121.5418, section591: '34' },
  { cityCode: 'F', name: '土城區', postCode: '236', lat: 24.9722, lng: 121.4434, section591: '39' },
  { cityCode: 'F', name: '蘆洲區', postCode: '247', lat: 25.0849, lng: 121.4737, section591: '48' },
  { cityCode: 'F', name: '林口區', postCode: '244', lat: 25.0775, lng: 121.3717, section591: '46' },
  { cityCode: 'F', name: '汐止區', postCode: '221', lat: 25.068, lng: 121.6593, section591: '27' },
  { cityCode: 'F', name: '淡水區', postCode: '251', lat: 25.1719, lng: 121.4434, section591: '50' },
  { cityCode: 'F', name: '泰山區', postCode: '243', lat: 25.0588, lng: 121.4308, section591: '45' },
  { cityCode: 'F', name: '五股區', postCode: '248', lat: 25.083, lng: 121.4382, section591: '49' },
  { cityCode: 'F', name: '三峽區', postCode: '237', lat: 24.9344, lng: 121.369, section591: '40' },
  { cityCode: 'F', name: '樹林區', postCode: '238', lat: 24.9907, lng: 121.4205, section591: '41' },
  { cityCode: 'F', name: '鶯歌區', postCode: '239', lat: 24.9554, lng: 121.3543, section591: '42' },

  // 桃園市 (H, regionid=6)
  { cityCode: 'H', name: '桃園區', postCode: '330', lat: 24.9936, lng: 121.301, section591: '73' },
  { cityCode: 'H', name: '中壢區', postCode: '320', lat: 24.965, lng: 121.2248, section591: '67' },
  { cityCode: 'H', name: '平鎮區', postCode: '324', lat: 24.9292, lng: 121.2056, section591: '68' },
  { cityCode: 'H', name: '龍潭區', postCode: '325', lat: 24.8648, lng: 121.2163, section591: '69' },
  { cityCode: 'H', name: '楊梅區', postCode: '326', lat: 24.9102, lng: 121.1458, section591: '70' },
  { cityCode: 'H', name: '龜山區', postCode: '333', lat: 25.025, lng: 121.3638, section591: '74' },
  { cityCode: 'H', name: '八德區', postCode: '334', lat: 24.9483, lng: 121.2847, section591: '75' },
  { cityCode: 'H', name: '大溪區', postCode: '335', lat: 24.8806, lng: 121.2869, section591: '76' },
  { cityCode: 'H', name: '大園區', postCode: '337', lat: 25.0644, lng: 121.1994, section591: '78' },
  { cityCode: 'H', name: '蘆竹區', postCode: '338', lat: 25.0454, lng: 121.2889, section591: '79' },
  { cityCode: 'H', name: '觀音區', postCode: '328', lat: 25.0359, lng: 121.0819, section591: '72' },

  // 新竹市 (O, regionid=4) & 新竹縣 (J, regionid=5)
  { cityCode: 'O', name: '東區', postCode: '300', lat: 24.8015, lng: 120.9912, section591: '371' },
  { cityCode: 'O', name: '北區', postCode: '301', lat: 24.8152, lng: 120.9554, section591: '372' },
  { cityCode: 'O', name: '香山區', postCode: '309', lat: 24.7695, lng: 120.9351, section591: '370' },
  { cityCode: 'J', name: '竹北市', postCode: '302', lat: 24.8387, lng: 121.0177, section591: '54' },
  { cityCode: 'J', name: '湖口鄉', postCode: '303', lat: 24.9012, lng: 121.0439, section591: '55' },
  { cityCode: 'J', name: '新豐鄉', postCode: '304', lat: 24.8998, lng: 120.9854, section591: '56' },
  { cityCode: 'J', name: '寶山鄉', postCode: '308', lat: 24.7568, lng: 120.9876, section591: '60' },
  { cityCode: 'J', name: '竹東鎮', postCode: '310', lat: 24.7368, lng: 121.0912, section591: '61' },

  // 苗栗縣 (K, regionid=7)
  { cityCode: 'K', name: '竹南鎮', postCode: '350', lat: 24.6865, lng: 120.8781, section591: '80' },
  { cityCode: 'K', name: '頭份市', postCode: '351', lat: 24.6879, lng: 120.9102, section591: '81' },
  { cityCode: 'K', name: '後龍鎮', postCode: '356', lat: 24.6143, lng: 120.7885, section591: '85' },
  { cityCode: 'K', name: '苗栗市', postCode: '360', lat: 24.5602, lng: 120.8214, section591: '88' },

  // 台中市 (B, regionid=8) — Verified 591 section IDs
  { cityCode: 'B', name: '西屯區', postCode: '407', lat: 24.1788, lng: 120.6409, section591: '104' },
  { cityCode: 'B', name: '北屯區', postCode: '406', lat: 24.1825, lng: 120.6865, section591: '103' },
  { cityCode: 'B', name: '南屯區', postCode: '408', lat: 24.1381, lng: 120.6412, section591: '105' },
  { cityCode: 'B', name: '西區', postCode: '403', lat: 24.1424, lng: 120.6657, section591: '101' },
  { cityCode: 'B', name: '北區', postCode: '404', lat: 24.1618, lng: 120.6821, section591: '102' },
  { cityCode: 'B', name: '南區', postCode: '402', lat: 24.1211, lng: 120.6634, section591: '100' },
  { cityCode: 'B', name: '東區', postCode: '401', lat: 24.1369, lng: 120.7016, section591: '99' },
  { cityCode: 'B', name: '中區', postCode: '400', lat: 24.1436, lng: 120.6795, section591: '98' },
  { cityCode: 'B', name: '太平區', postCode: '411', lat: 24.1264, lng: 120.7185, section591: '106' },
  { cityCode: 'B', name: '大里區', postCode: '412', lat: 24.0994, lng: 120.6773, section591: '107' },
  { cityCode: 'B', name: '霧峰區', postCode: '413', lat: 24.0616, lng: 120.7003, section591: '108' },
  { cityCode: 'B', name: '烏日區', postCode: '414', lat: 24.1076, lng: 120.6238, section591: '109' },
  { cityCode: 'B', name: '豐原區', postCode: '420', lat: 24.2521, lng: 120.723, section591: '110' },
  { cityCode: 'B', name: '后里區', postCode: '421', lat: 24.3049, lng: 120.7107, section591: '111' },
  { cityCode: 'B', name: '潭子區', postCode: '427', lat: 24.2095, lng: 120.7052, section591: '116' },
  { cityCode: 'B', name: '大雅區', postCode: '428', lat: 24.2291, lng: 120.6478, section591: '117' },
  { cityCode: 'B', name: '神岡區', postCode: '429', lat: 24.2577, lng: 120.6615, section591: '118' },
  { cityCode: 'B', name: '大肚區', postCode: '432', lat: 24.1536, lng: 120.5453, section591: '119' },
  { cityCode: 'B', name: '沙鹿區', postCode: '433', lat: 24.2332, lng: 120.5657, section591: '120' },
  { cityCode: 'B', name: '龍井區', postCode: '434', lat: 24.1927, lng: 120.5458, section591: '121' },
  { cityCode: 'B', name: '梧棲區', postCode: '435', lat: 24.2547, lng: 120.5315, section591: '122' },
  { cityCode: 'B', name: '清水區', postCode: '436', lat: 24.2686, lng: 120.5767, section591: '123' },
  { cityCode: 'B', name: '大甲區', postCode: '437', lat: 24.3489, lng: 120.6224, section591: '124' },

  // 彰化縣 (N, regionid=10)
  { cityCode: 'N', name: '彰化市', postCode: '500', lat: 24.0757, lng: 120.5446, section591: '127' },
  { cityCode: 'N', name: '鹿港鎮', postCode: '505', lat: 24.0569, lng: 120.4352, section591: '131' },
  { cityCode: 'N', name: '伸港鄉', postCode: '509', lat: 24.1476, lng: 120.4871, section591: '135' },
  { cityCode: 'N', name: '員林市', postCode: '510', lat: 23.9592, lng: 120.5742, section591: '136' },
  { cityCode: 'N', name: '大村鄉', postCode: '515', lat: 23.9936, lng: 120.5443, section591: '141' },
  { cityCode: 'N', name: '田中鎮', postCode: '520', lat: 23.8588, lng: 120.5857, section591: '143' },

  // 南投縣 (M, regionid=11)
  { cityCode: 'M', name: '南投市', postCode: '540', lat: 23.9157, lng: 120.6869, section591: '153' },
  { cityCode: 'M', name: '草屯鎮', postCode: '542', lat: 23.9776, lng: 120.6845, section591: '155' },
  { cityCode: 'M', name: '埔里鎮', postCode: '545', lat: 23.9663, lng: 120.9696, section591: '157' },
  { cityCode: 'M', name: '竹山鎮', postCode: '557', lat: 23.7563, lng: 120.6841, section591: '164' },

  // 雲林縣 (P, regionid=14)
  { cityCode: 'P', name: '虎尾鎮', postCode: '632', lat: 23.7082, lng: 120.4313, section591: '187' },
  { cityCode: 'P', name: '斗六市', postCode: '640', lat: 23.7094, lng: 120.5434, section591: '194' },
  { cityCode: 'P', name: '西螺鎮', postCode: '648', lat: 23.7995, lng: 120.4648, section591: '198' },

  // 嘉義市 (I, regionid=12) & 嘉義縣 (Q, regionid=13)
  { cityCode: 'I', name: '西區', postCode: '600', lat: 23.4813, lng: 120.4328, section591: '373' },
  { cityCode: 'I', name: '東區', postCode: '601', lat: 23.4801, lng: 120.4658, section591: '374' },
  { cityCode: 'Q', name: '水上鄉', postCode: '608', lat: 23.4282, lng: 120.3982, section591: '173' },
  { cityCode: 'Q', name: '太保市', postCode: '612', lat: 23.4596, lng: 120.3328, section591: '175' },
  { cityCode: 'Q', name: '朴子市', postCode: '613', lat: 23.4649, lng: 120.2469, section591: '176' },
  { cityCode: 'Q', name: '民雄鄉', postCode: '621', lat: 23.5554, lng: 120.4284, section591: '180' },

  // 台南市 (D, regionid=15)
  { cityCode: 'D', name: '東區', postCode: '701', lat: 22.9877, lng: 120.2269, section591: '206' },
  { cityCode: 'D', name: '南區', postCode: '702', lat: 22.9682, lng: 120.1886, section591: '207' },
  { cityCode: 'D', name: '中西區', postCode: '700', lat: 22.9922, lng: 120.1972, section591: '208' },
  { cityCode: 'D', name: '北區', postCode: '704', lat: 23.0085, lng: 120.2054, section591: '209' },
  { cityCode: 'D', name: '安平區', postCode: '708', lat: 22.9931, lng: 120.1645, section591: '210' },
  { cityCode: 'D', name: '安南區', postCode: '709', lat: 23.0472, lng: 120.1846, section591: '211' },
  { cityCode: 'D', name: '永康區', postCode: '710', lat: 23.026, lng: 120.257, section591: '212' },
  { cityCode: 'D', name: '歸仁區', postCode: '711', lat: 22.9672, lng: 120.2939, section591: '213' },
  { cityCode: 'D', name: '仁德區', postCode: '717', lat: 22.9612, lng: 120.2512, section591: '219' },
  { cityCode: 'D', name: '善化區', postCode: '741', lat: 23.1322, lng: 120.2968, section591: '238' },
  { cityCode: 'D', name: '新市區', postCode: '744', lat: 23.0789, lng: 120.2952, section591: '241' },

  // 高雄市 (E, regionid=17)
  { cityCode: 'E', name: '鼓山區', postCode: '804', lat: 22.6512, lng: 120.2817, section591: '247' },
  { cityCode: 'E', name: '左營區', postCode: '813', lat: 22.6873, lng: 120.2996, section591: '253' },
  { cityCode: 'E', name: '三民區', postCode: '807', lat: 22.6481, lng: 120.323, section591: '250' },
  { cityCode: 'E', name: '苓雅區', postCode: '802', lat: 22.6269, lng: 120.3125, section591: '245' },
  { cityCode: 'E', name: '前鎮區', postCode: '806', lat: 22.5964, lng: 120.3168, section591: '249' },
  { cityCode: 'E', name: '新興區', postCode: '800', lat: 22.6313, lng: 120.3055, section591: '243' },
  { cityCode: 'E', name: '前金區', postCode: '801', lat: 22.6274, lng: 120.2943, section591: '244' },
  { cityCode: 'E', name: '鹽埕區', postCode: '803', lat: 22.6246, lng: 120.2837, section591: '246' },
  { cityCode: 'E', name: '楠梓區', postCode: '811', lat: 22.7285, lng: 120.3282, section591: '251' },
  { cityCode: 'E', name: '小港區', postCode: '812', lat: 22.5649, lng: 120.3541, section591: '252' },
  { cityCode: 'E', name: '鳳山區', postCode: '830', lat: 22.6272, lng: 120.3574, section591: '268' },
  { cityCode: 'E', name: '仁武區', postCode: '814', lat: 22.7014, lng: 120.3478, section591: '254' },
  { cityCode: 'E', name: '橋頭區', postCode: '825', lat: 22.7574, lng: 120.3058, section591: '263' },
  { cityCode: 'E', name: '鳥松區', postCode: '833', lat: 22.6594, lng: 120.3645, section591: '271' },

  // 屏東縣 (T, regionid=19)
  { cityCode: 'T', name: '屏東市', postCode: '900', lat: 22.6761, lng: 120.4941, section591: '295' },
  { cityCode: 'T', name: '長治鄉', postCode: '908', lat: 22.6774, lng: 120.5276, section591: '303' },
  { cityCode: 'T', name: '內埔鄉', postCode: '912', lat: 22.6119, lng: 120.5668, section591: '306' },
  { cityCode: 'T', name: '萬丹鄉', postCode: '913', lat: 22.5898, lng: 120.4844, section591: '307' },
  { cityCode: 'T', name: '潮州鎮', postCode: '920', lat: 22.5504, lng: 120.5427, section591: '308' },

  // 宜蘭縣 (G, regionid=21)
  { cityCode: 'G', name: '宜蘭市', postCode: '260', lat: 24.757, lng: 121.753, section591: '328' },
  { cityCode: 'G', name: '頭城鎮', postCode: '261', lat: 24.8592, lng: 121.8235, section591: '329' },
  { cityCode: 'G', name: '礁溪鄉', postCode: '262', lat: 24.8233, lng: 121.7712, section591: '330' },
  { cityCode: 'G', name: '羅東鎮', postCode: '265', lat: 24.6771, lng: 121.7669, section591: '333' },
  { cityCode: 'G', name: '冬山鄉', postCode: '269', lat: 24.6345, lng: 121.7923, section591: '337' },

  // 花蓮縣 (U, regionid=23) & 台東縣 (V, regionid=22)
  { cityCode: 'U', name: '花蓮市', postCode: '970', lat: 23.9872, lng: 121.6016, section591: '357' },
  { cityCode: 'U', name: '新城鄉', postCode: '971', lat: 24.0273, lng: 121.6075, section591: '358' },
  { cityCode: 'U', name: '吉安鄉', postCode: '973', lat: 23.9721, lng: 121.5644, section591: '360' },
  { cityCode: 'V', name: '台東市', postCode: '950', lat: 22.7583, lng: 121.1444, section591: '341' },
  { cityCode: 'V', name: '卑南鄉', postCode: '954', lat: 22.7852, lng: 121.0846, section591: '345' },
];

export const TAIWAN_SUBAREAS_BY_POSTCODE: Readonly<Record<string, readonly SubareaOptionDto[]>> = {
  '242': [
    {
      id: 11051,
      name: '新莊市區生活圈',
      lat: 25.0438,
      lng: 121.4514,
      radiusKm: 2.2,
      keywords: ['新莊', '中正路', '中港', '幸福', '新泰', '復興', '中華', '自立', '公園', '體育館', '豐年'],
    },
    {
      id: 10496,
      name: '新莊副都心重劃區',
      lat: 25.0569,
      lng: 121.4488,
      radiusKm: 1.8,
      keywords: ['副都心', '中央路', '榮華', '富貴', '昌平', '中原', '昌隆', '中信', '中平', '宏匯'],
    },
    {
      id: 10495,
      name: '頭前重劃區',
      lat: 25.0558,
      lng: 121.4601,
      radiusKm: 1.6,
      keywords: ['頭前', '福美', '福德', '思源', '化成', '中原東', '幸福東', '頭興'],
    },
    {
      id: 10990,
      name: '民安生活圈',
      lat: 25.0228,
      lng: 121.4285,
      radiusKm: 1.8,
      keywords: ['民安', '鴻金寶', '四維', '西盛', '後港', '建安', '建國', '光華', '八德'],
    },
    {
      id: 10984,
      name: '迴龍丹鳳生活圈',
      lat: 25.0257,
      lng: 121.4162,
      radiusKm: 1.8,
      keywords: ['迴龍', '丹鳳', '龍安', '富國', '雙鳳', '天祥', '新北大道七段', '壽山'],
    },
  ],
  '407': [
    {
      id: 20101,
      name: '七期重劃區',
      lat: 24.1618,
      lng: 120.6462,
      radiusKm: 2.0,
      keywords: ['七期', '市政', '惠中', '惠來', '市政北', '朝富', '河南', '台灣大道三段', '歌劇院', '新光'],
    },
    {
      id: 20102,
      name: '水湳經貿園區',
      lat: 24.1862,
      lng: 120.6545,
      radiusKm: 2.2,
      keywords: ['水湳', '經貿', '中央公園', '中清', '凱旋', '大鵬', '敦化', '黎明路三段'],
    },
    {
      id: 20103,
      name: '逢甲生活圈',
      lat: 24.1785,
      lng: 120.6468,
      radiusKm: 1.8,
      keywords: ['逢甲', '福星', '西屯路', '青海', '至善', '烈美', '上石', '文華'],
    },
  ],
  '406': [
    {
      id: 20201,
      name: '十四期重劃區',
      lat: 24.1905,
      lng: 120.6845,
      radiusKm: 2.2,
      keywords: ['十四期', '14期', '崇德', '松竹', '山西', '梅川', '仁平', '洲際', '環中'],
    },
    {
      id: 20202,
      name: '機捷特區',
      lat: 24.1932,
      lng: 120.7061,
      radiusKm: 1.8,
      keywords: ['機捷', '敦富', '南興', '北屯總站', '好市多', '碧柳', '溝背'],
    },
    {
      id: 20203,
      name: '單元十二重劃區',
      lat: 24.1796,
      lng: 120.7034,
      radiusKm: 1.8,
      keywords: ['單元十二', '單元12', '南興', '松竹五路', '軍福', '旱溪', '葳格'],
    },
  ],
  '408': [
    {
      id: 20301,
      name: '單元二重劃區',
      lat: 24.1489,
      lng: 120.6295,
      radiusKm: 2.0,
      keywords: ['單元二', '單元2', '公益路二段', '龍富', '益豐', '黎明路', '市政南'],
    },
    {
      id: 20302,
      name: '八期重劃區',
      lat: 24.1328,
      lng: 120.6476,
      radiusKm: 1.8,
      keywords: ['八期', '8期', '文心南', '豐樂', '向心南', '永春東', '好市多', '迪卡儂'],
    },
  ],
  '403': [
    {
      id: 20401,
      name: '草悟道生活圈',
      lat: 24.1465,
      lng: 120.6632,
      radiusKm: 1.8,
      keywords: ['草悟道', '勤美', '公益', '中興街', '美村', '公正', '向上', '英才', '台灣大道二段'],
    },
  ],
  '414': [
    {
      id: 20501,
      name: '烏日高鐵特區',
      lat: 24.1112,
      lng: 120.6148,
      radiusKm: 2.2,
      keywords: ['高鐵', '三榮', '健行', '站區', '學田', '榮和', '林新'],
    },
  ],
};

export function findSubareaById(sid?: string): SubareaOptionDto | undefined {
  if (!sid) return undefined;
  const numId = Number(sid);
  if (!Number.isInteger(numId)) return undefined;
  for (const list of Object.values(TAIWAN_SUBAREAS_BY_POSTCODE)) {
    const hit = list.find((s) => s.id === numId);
    if (hit) return hit;
  }
  return undefined;
}

export function getCityMeta(cityCode: string): CityGeoMeta {
  return TAIWAN_CITY_META[cityCode] ?? TAIWAN_CITY_META.F;
}

export function getAreasByCityCode(cityCode: string): readonly DistrictGeoRecord[] {
  return TAIWAN_DISTRICTS.filter((d) => d.cityCode === cityCode);
}

export function getSubareasByPostCode(postCode: string): readonly SubareaOptionDto[] {
  return TAIWAN_SUBAREAS_BY_POSTCODE[postCode] ?? [];
}

export function findDistrictRecord(
  cityCode: string,
  postCode?: string,
  districtName?: string
): DistrictGeoRecord | undefined {
  if (postCode) {
    const byZip = TAIWAN_DISTRICTS.find((d) => d.postCode === postCode);
    if (byZip) return byZip;
  }
  if (districtName) {
    const cleaned = districtName.trim();
    const byName = TAIWAN_DISTRICTS.find(
      (d) => d.cityCode === cityCode && (d.name === cleaned || cleaned.includes(d.name))
    );
    if (byName) return byName;
  }
  return undefined;
}

export function approxDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * 111.0;
  const dLng = (lng2 - lng1) * 111.0 * Math.cos(((lat1 + lat2) / 2) * rad);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}

/**
 * Resolves a map center coordinate & zoom level into the nearest Taiwan city/district.
 * Zoom >= 13 targets the closest district; zoom < 13 expands to the city-wide ("全區") scope.
 */
export function resolveLocationByCoordinates(
  lat: number,
  lng: number,
  zoom: number
): ResolvedLocationDto {
  let nearest = TAIWAN_DISTRICTS[0];
  let bestDist = Number.POSITIVE_INFINITY;

  for (const district of TAIWAN_DISTRICTS) {
    const d = approxDistanceKm(lat, lng, district.lat, district.lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = district;
    }
  }

  const cityMeta = getCityMeta(nearest.cityCode);
  const useDistrict = zoom >= 13;

  return {
    cityCode: cityMeta.code,
    cityName: cityMeta.name,
    postCode: useDistrict ? nearest.postCode : '',
    districtName: useDistrict ? nearest.name : '',
    scope: useDistrict ? 'district' : 'city',
    lat: useDistrict ? nearest.lat : cityMeta.lat,
    lng: useDistrict ? nearest.lng : cityMeta.lng,
    distanceKm: Number(bestDist.toFixed(2)),
  };
}

/**
 * Deterministic golden-angle spiral offset so district-level markers never stack on the same pixel.
 */
export function applySpiralJitter(
  lat: number,
  lng: number,
  slotIndex: number
): { readonly lat: number; readonly lng: number } {
  if (slotIndex <= 0) return { lat, lng };
  const goldenAngle = 2.399963229728653; // ~137.5 degrees in radians
  const radiusDeg = 0.0012 * Math.sqrt(slotIndex); // ~130m to ~450m
  const angle = slotIndex * goldenAngle;
  return {
    lat: Number((lat + radiusDeg * Math.cos(angle)).toFixed(6)),
    lng: Number((lng + radiusDeg * Math.sin(angle) * 1.1).toFixed(6)),
  };
}
