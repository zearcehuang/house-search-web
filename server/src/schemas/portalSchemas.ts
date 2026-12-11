import { z } from 'zod';
import type { BuilderTier } from '../types/dto.js';
import type { PortalId } from '../types/portalDto.js';

export const DEFAULT_PORTAL_IDS: readonly PortalId[] = [
  '591',
  'housefun',
  'houseprice',
  'hbhousing',
  'rakuya',
  'sinyi',
  'yungching',
  'etwarm',
];

const PORTAL_ID_ENUM = z.enum([
  '591',
  'housefun',
  'houseprice',
  'hbhousing',
  'rakuya',
  'sinyi',
  'yungching',
  'etwarm',
]);
const BUILDER_TIER_ENUM = z.enum(['tier0', 'tier1', 'tier2']);

const csvPortals = z
  .string()
  .optional()
  .transform((val, ctx): PortalId[] => {
    if (!val || !val.trim()) {
      return [...DEFAULT_PORTAL_IDS];
    }
    const parsed: PortalId[] = [];
    for (const part of val.split(',').map((s) => s.trim()).filter(Boolean)) {
      const check = PORTAL_ID_ENUM.safeParse(part);
      if (!check.success) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Invalid portal id: ${part}` });
        return z.NEVER;
      }
      parsed.push(check.data);
    }
    return parsed;
  });

const csvIntArray = z
  .string()
  .optional()
  .transform((val) => {
    if (!val || !val.trim()) return [] as number[];
    return val
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 0);
  });

const csvBuilderTiers = z
  .string()
  .optional()
  .transform((val, ctx): BuilderTier[] => {
    if (!val || !val.trim()) return [];
    const parsed: BuilderTier[] = [];
    for (const part of val.split(',').map((s) => s.trim()).filter(Boolean)) {
      const check = BUILDER_TIER_ENUM.safeParse(part);
      if (!check.success) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Invalid builderTier: ${part}` });
        return z.NEVER;
      }
      parsed.push(check.data);
    }
    return parsed;
  });

const csvStringArray = z
  .string()
  .optional()
  .transform((val) =>
    !val || !val.trim()
      ? ([] as string[])
      : val.split(',').map((s) => s.trim()).filter(Boolean)
  );

const optionalNumber = z
  .string()
  .optional()
  .transform((val, ctx): number | undefined => {
    if (val === undefined || val === '') return undefined;
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Must be a non-negative number' });
      return z.NEVER;
    }
    return n;
  });

const optionalBoolean = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => (v === undefined ? undefined : v === 'true'));

const maxPagesSchema = z
  .string()
  .optional()
  .transform((val, ctx): number => {
    if (val === undefined || val === '') return 3;
    const n = Number(val);
    if (!Number.isInteger(n) || n < 1 || n > 8) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'maxPages must be an integer between 1 and 8' });
      return z.NEVER;
    }
    return n;
  });

export const areasQuerySchema = z.object({
  cityCode: z.string().trim().min(1).max(4),
});

export const subareasQuerySchema = z.object({
  postCode: z.string().trim().regex(/^\d{3}$/, 'postCode must be a 3-digit Taiwan postal code'),
});

export const resolveLocationQuerySchema = z.object({
  lat: z.coerce.number().min(20).max(27),
  lng: z.coerce.number().min(118).max(124),
  zoom: z.coerce.number().min(5).max(20).default(13),
});

export const portalScanQuerySchema = z.object({
  portals: csvPortals,
  cityCode: z.string().trim().min(1).max(4).default('F'),
  postCode: z.string().trim().regex(/^(\d{3})?$/).optional(),
  sid: z.string().trim().max(20).optional(),
  rooms: csvIntArray,
  buildingTypes: csvIntArray,
  builderTiers: csvBuilderTiers,
  builderIds: csvStringArray,
  includeSubsidiaries: optionalBoolean.transform((v) => v ?? true),
  hasParking: optionalBoolean.transform((v) => v ?? true),
  excludeNonResidential: optionalBoolean.transform((v) => v ?? true),
  newOnly: optionalBoolean.transform((v) => v ?? false),
  priceDropOnly: optionalBoolean.transform((v) => v ?? false),
  multiPortalOnly: optionalBoolean.transform((v) => v ?? false),
  minPrice: optionalNumber,
  maxPrice: optionalNumber,
  minPing: optionalNumber,
  maxPing: optionalNumber,
  maxAge: optionalNumber,
  keyword: z.string().trim().max(80).optional(),
  sortBy: z.enum(['newest', 'price_asc', 'price_desc', 'unit_price_asc', 'portal_count']).default('newest'),
  source: z.enum(['auto', 'live', 'mock']).default('auto'),
  maxPages: maxPagesSchema,
  forceRefresh: optionalBoolean.transform((v) => v ?? false),
});

export type PortalScanParams = z.infer<typeof portalScanQuerySchema>;
