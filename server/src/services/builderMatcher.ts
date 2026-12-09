import { BUILDER_GROUPS } from '../data/builderRegistry.js';
import type { BuilderGroupDto, BuilderMatchDto, BuilderTier } from '../types/dto.js';

export interface ListingTextFields {
  readonly builderName?: string | null;
  readonly communityName?: string | null;
  readonly title?: string | null;
}

export interface BuilderFilterCriteria {
  readonly builderTiers: readonly BuilderTier[];
  readonly builderIds: readonly string[];
  readonly includeSubsidiaries: boolean;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

function matchAgainstText(
  text: string,
  groups: readonly BuilderGroupDto[],
  matchedBy: BuilderMatchDto['matchedBy'],
  includeSubsidiaries: boolean
): BuilderMatchDto | null {
  if (!text) return null;

  for (const group of groups) {
    // Check subsidiaries first so specific subsidiary labels (e.g., 理仁建設) take precedence over generic names.
    if (includeSubsidiaries) {
      for (const sub of group.subsidiaries) {
        const hit = sub.keywords.some((kw) => text.includes(kw.toLowerCase()));
        if (hit) {
          return {
            groupId: group.id,
            tier: group.tier,
            groupName: group.name,
            matchedEntity: sub.name,
            isSubsidiary: true,
            matchedBy,
          };
        }
      }
    }

    const parentHit = group.parentKeywords.some((kw) => text.includes(kw.toLowerCase()));
    if (parentHit) {
      return {
        groupId: group.id,
        tier: group.tier,
        groupName: group.name,
        matchedEntity: group.name,
        isSubsidiary: false,
        matchedBy,
      };
    }
  }

  return null;
}

/**
 * Matches a listing against the Tier 0-2 builder registry.
 * Priority order: explicit builderName -> communityName -> listing title.
 */
export function matchListingBuilder(
  fields: ListingTextFields,
  includeSubsidiaries = true
): BuilderMatchDto | null {
  const builderText = normalizeText(fields.builderName);
  const byBuilder = matchAgainstText(builderText, BUILDER_GROUPS, 'builder_field', includeSubsidiaries);
  if (byBuilder) return byBuilder;

  const communityText = normalizeText(fields.communityName);
  const byCommunity = matchAgainstText(communityText, BUILDER_GROUPS, 'community_name', includeSubsidiaries);
  if (byCommunity) return byCommunity;

  const titleText = normalizeText(fields.title);
  return matchAgainstText(titleText, BUILDER_GROUPS, 'listing_title', includeSubsidiaries);
}

/**
 * Checks whether a listing satisfies the user's selected builder tiers / specific builder IDs.
 */
export function satisfiesBuilderFilter(
  fields: ListingTextFields,
  criteria: BuilderFilterCriteria
): { readonly matched: boolean; readonly builderMatch: BuilderMatchDto | null } {
  const hasBuilderFilter = criteria.builderTiers.length > 0 || criteria.builderIds.length > 0;

  // Always compute match with subsidiaries enabled for display badges when no filter restricts it.
  const match = matchListingBuilder(
    fields,
    hasBuilderFilter ? criteria.includeSubsidiaries : true
  );

  if (!hasBuilderFilter) {
    return { matched: true, builderMatch: match };
  }

  if (!match) {
    return { matched: false, builderMatch: null };
  }

  // If specific builderIds are chosen, match those directly (OR with tiers if both provided).
  const tierMatched = criteria.builderTiers.length > 0 && criteria.builderTiers.includes(match.tier);
  const idMatched = criteria.builderIds.length > 0 && criteria.builderIds.includes(match.groupId);

  if (criteria.builderIds.length > 0 && criteria.builderTiers.length > 0) {
    return { matched: tierMatched || idMatched, builderMatch: match };
  }
  if (criteria.builderIds.length > 0) {
    return { matched: idMatched, builderMatch: match };
  }
  return { matched: tierMatched, builderMatch: match };
}
