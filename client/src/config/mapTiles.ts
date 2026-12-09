// 100% free, keyless map tile definitions (Taiwan NLSC official WMTS + OpenStreetMap).

export type BaseMapId = 'nlsc-emap' | 'nlsc-emap01' | 'nlsc-photo-mix' | 'osm';

export type OverlayId = 'nlsc-urban' | 'nlsc-landsect';

export interface MapTileConfig {
  readonly id: BaseMapId;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
  readonly url: string;
  readonly attribution: string;
  readonly maxZoom: number;
  readonly minZoom: number;
  readonly isNlsc: boolean;
}

export interface OverlayTileConfig {
  readonly id: OverlayId;
  readonly name: string;
  readonly description: string;
  readonly url: string;
  readonly attribution: string;
  readonly maxZoom: number;
  readonly minZoom: number;
}

export interface MapLayerPrefs {
  readonly baseMapId: BaseMapId;
  readonly enabledOverlays: readonly OverlayId[];
  readonly overlayOpacity: number;
}

const NLSC_ATTRIBUTION =
  '&copy; <a href="https://maps.nlsc.gov.tw/" target="_blank" rel="noopener noreferrer">內政部國土測繪中心</a>';

const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

export const FREE_BASE_MAPS: readonly MapTileConfig[] = [
  {
    id: 'nlsc-emap',
    name: '臺灣通用電子地圖',
    shortName: '通用電子',
    description: 'NLSC 官方全繁體中文，台灣路名與重劃區最完整',
    url: 'https://wmts.nlsc.gov.tw/wmts/EMAP/default/GoogleMapsCompatible/{z}/{y}/{x}',
    attribution: `${NLSC_ATTRIBUTION}（臺灣通用電子地圖）`,
    maxZoom: 19,
    minZoom: 6,
    isNlsc: true,
  },
  {
    id: 'nlsc-emap01',
    name: '通用電子地圖（淡色版）',
    shortName: '淡色版',
    description: '低干擾灰階底圖，突顯 T0～T2 房價標籤',
    url: 'https://wmts.nlsc.gov.tw/wmts/EMAP01/default/GoogleMapsCompatible/{z}/{y}/{x}',
    attribution: `${NLSC_ATTRIBUTION}（通用電子地圖淡色版）`,
    maxZoom: 19,
    minZoom: 6,
    isNlsc: true,
  },
  {
    id: 'nlsc-photo-mix',
    name: '正射衛星混合圖',
    shortName: '衛星混合',
    description: '航照衛星影像疊加道路標註，檢視周邊棟距與環境',
    url: 'https://wmts.nlsc.gov.tw/wmts/PHOTO_MIX/default/GoogleMapsCompatible/{z}/{y}/{x}',
    attribution: `${NLSC_ATTRIBUTION}（正射影像混合圖）`,
    maxZoom: 19,
    minZoom: 6,
    isNlsc: true,
  },
  {
    id: 'osm',
    name: 'OpenStreetMap 標準圖',
    shortName: 'OSM',
    description: '全球開源免費圖磚（同時作為備援底圖）',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: OSM_ATTRIBUTION,
    maxZoom: 19,
    minZoom: 5,
    isNlsc: false,
  },
];

export const FREE_OVERLAY_LAYERS: readonly OverlayTileConfig[] = [
  {
    id: 'nlsc-urban',
    name: '都市計畫使用分區',
    description: '檢視住宅區、商業區、工業區與公園綠地分區',
    url: 'https://wmts.nlsc.gov.tw/wmts/URBAN/default/GoogleMapsCompatible/{z}/{y}/{x}',
    attribution: `${NLSC_ATTRIBUTION}（都市計畫使用分區）`,
    maxZoom: 19,
    minZoom: 10,
  },
  {
    id: 'nlsc-landsect',
    name: '段籍／地段界線',
    description: '顯示各重劃區與行政區地段界線（縮放至街區顯示）',
    url: 'https://wmts.nlsc.gov.tw/wmts/LANDSECT/default/GoogleMapsCompatible/{z}/{y}/{x}',
    attribution: `${NLSC_ATTRIBUTION}（段籍圖）`,
    maxZoom: 19,
    minZoom: 12,
  },
];

export const FALLBACK_BASE_MAP_ID: BaseMapId = 'osm';

export const DEFAULT_MAP_LAYER_PREFS: MapLayerPrefs = {
  baseMapId: 'nlsc-emap',
  enabledOverlays: [],
  overlayOpacity: 0.55,
};

export function getBaseMapById(id: BaseMapId): MapTileConfig {
  return FREE_BASE_MAPS.find((item) => item.id === id) ?? FREE_BASE_MAPS[0];
}
