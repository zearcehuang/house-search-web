import { env } from '../../config/env.js';
import {
  findDistrictRecord,
  getCityMeta,
  TAIWAN_CITY_META,
  type CityGeoMeta,
} from '../../data/taiwanLocations.js';
import type { PortalFetchState, PortalId, PortalListingRaw, PortalMetaDto } from '../../types/portalDto.js';

export interface PortalScanQuery {
  readonly cityCode: string;
  readonly postCode?: string;
  readonly districtName?: string;
  readonly rooms: readonly number[];
  readonly hasParking: boolean;
  readonly minPrice?: number;
  readonly maxPrice?: number;
  readonly minPing?: number;
  readonly maxPing?: number;
  readonly maxAge?: number;
  readonly keyword?: string;
}

export interface PortalFetchOutcome {
  readonly id: PortalId;
  readonly name: string;
  readonly status: PortalFetchState;
  readonly items: readonly PortalListingRaw[];
  readonly searchUrl: string;
  readonly message: string;
  readonly durationMs: number;
  readonly page?: number;
  readonly pagesFetched?: number;
  readonly hasMore?: boolean;
  readonly estimatedTotal?: number;
  readonly cached?: boolean;
  readonly stale?: boolean;
}

export interface IPortalAdapter {
  readonly meta: PortalMetaDto;
  buildSearchUrl(query: PortalScanQuery, page?: number): string;
  /** Canonical cache key including only query fields that actually change upstream results for this portal. */
  buildCacheKey?(query: PortalScanQuery, page: number): string;
  fetchLive(query: PortalScanQuery): Promise<PortalFetchOutcome>;
  fetchPage?(query: PortalScanQuery, page: number, signal?: AbortSignal): Promise<PortalFetchOutcome>;
}

export const PORTAL_CITY_INFO: Readonly<Record<string, CityGeoMeta>> = TAIWAN_CITY_META;

export function resolveCityInfo(cityCode: string): CityGeoMeta {
  return getCityMeta(cityCode);
}

export function resolveDistrictInfo(cityCode: string, postCode?: string, fallbackName?: string) {
  return findDistrictRecord(cityCode, postCode, fallbackName);
}

export function decodeUnicodeEscapes(input: string): string {
  return input
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\\//g, '/');
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

export function stripHtmlTags(input: string): string {
  return decodeHtmlEntities(input.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

export function parseLayoutText(text: string): {
  readonly rooms: number | null;
  readonly livingRooms: number | null;
  readonly bathrooms: number | null;
} {
  const roomsMatch = text.match(/(\d+)\s*房/);
  const livingMatch = text.match(/(\d+)\s*廳/);
  const bathMatch = text.match(/(\d+)\s*衛/);
  return {
    rooms: roomsMatch ? Number(roomsMatch[1]) : null,
    livingRooms: livingMatch ? Number(livingMatch[1]) : null,
    bathrooms: bathMatch ? Number(bathMatch[1]) : null,
  };
}

export function inferBuildingCategory(label: string): number {
  if (label.includes('公寓')) return 4;
  if (label.includes('透天') || label.includes('別墅')) return 3;
  if (label.includes('套房')) return 1;
  if (label.includes('商辦') || label.includes('辦公')) return 2;
  return 0;
}

export async function fetchPortalHtml(
  url: string,
  timeoutMs = env.UPSTREAM_TIMEOUT_MS,
  externalSignal?: AbortSignal
): Promise<{
  readonly status: number;
  readonly html: string;
  readonly isCloudflareBlock: boolean;
}> {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal = externalSignal ? AbortSignal.any([timeoutSignal, externalSignal]) : timeoutSignal;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-TW,zh;q=0.9,en-US;q=0.8',
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    },
    signal,
  });

  const html = await response.text();
  const isCloudflareBlock =
    response.status === 403 ||
    html.includes('Just a moment...') ||
    html.includes('cf-browser-verification');

  return { status: response.status, html, isCloudflareBlock };
}
