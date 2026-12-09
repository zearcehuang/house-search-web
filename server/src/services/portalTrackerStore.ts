import fs from 'node:fs/promises';
import path from 'node:path';
import type { PortalId } from '../types/portalDto.js';

export interface TrackedListingRecord {
  readonly dedupeKey: string;
  readonly firstSeenAt: string;
  readonly lastSeenAt: string;
  readonly initialPrice: number;
  readonly previousPrice: number;
  readonly latestPrice: number;
  readonly seenPortals: readonly PortalId[];
}

interface TrackerFileSchema {
  readonly version: 1;
  readonly updatedAt: string;
  readonly records: Record<string, TrackedListingRecord>;
}

const NEW_LISTING_WINDOW_MS = 72 * 60 * 60 * 1000;

export interface TrackerEvaluation {
  readonly isNew: boolean;
  readonly isPriceDropped: boolean;
  readonly priceDropAmount: number;
  readonly firstSeenAt: string;
  readonly lastSeenAt: string;
}

/**
 * Local JSON file store for tracking first-seen timestamps and price drops across portal scans.
 */
export class PortalTrackerStore {
  private readonly filePath: string;
  private records: Record<string, TrackedListingRecord> = {};
  private loaded = false;

  constructor(filePath = path.resolve(process.cwd(), 'data', 'portal-tracker.json')) {
    this.filePath = filePath;
  }

  async load(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<TrackerFileSchema>;
      if (parsed.records && typeof parsed.records === 'object') {
        this.records = parsed.records;
      }
    } catch {
      this.records = {};
    }
    this.loaded = true;
  }

  async evaluateAndRecordBatch(
    entries: readonly {
      readonly dedupeKey: string;
      readonly price: number;
      readonly portalIds: readonly PortalId[];
    }[],
    now = new Date()
  ): Promise<ReadonlyMap<string, TrackerEvaluation>> {
    await this.load();
    const nowIso = now.toISOString();
    const nowMs = now.getTime();
    const evaluations = new Map<string, TrackerEvaluation>();

    for (const entry of entries) {
      const existing = this.records[entry.dedupeKey];
      if (!existing) {
        const record: TrackedListingRecord = {
          dedupeKey: entry.dedupeKey,
          firstSeenAt: nowIso,
          lastSeenAt: nowIso,
          initialPrice: entry.price,
          previousPrice: entry.price,
          latestPrice: entry.price,
          seenPortals: Array.from(new Set(entry.portalIds)),
        };
        this.records[entry.dedupeKey] = record;
        evaluations.set(entry.dedupeKey, {
          isNew: true,
          isPriceDropped: false,
          priceDropAmount: 0,
          firstSeenAt: nowIso,
          lastSeenAt: nowIso,
        });
        continue;
      }

      const previousPrice =
        entry.price !== existing.latestPrice ? existing.latestPrice : existing.previousPrice;
      const baselinePrice = Math.max(existing.initialPrice, previousPrice);
      const dropAmount =
        entry.price > 0 && baselinePrice > entry.price ? baselinePrice - entry.price : 0;
      const firstSeenMs = Date.parse(existing.firstSeenAt);
      const isNew = Number.isFinite(firstSeenMs) && nowMs - firstSeenMs <= NEW_LISTING_WINDOW_MS;

      this.records[entry.dedupeKey] = {
        dedupeKey: entry.dedupeKey,
        firstSeenAt: existing.firstSeenAt,
        lastSeenAt: nowIso,
        initialPrice: existing.initialPrice,
        previousPrice,
        latestPrice: entry.price,
        seenPortals: Array.from(new Set([...existing.seenPortals, ...entry.portalIds])),
      };

      evaluations.set(entry.dedupeKey, {
        isNew,
        isPriceDropped: dropAmount > 0,
        priceDropAmount: dropAmount,
        firstSeenAt: existing.firstSeenAt,
        lastSeenAt: nowIso,
      });
    }

    await this.persist();
    return evaluations;
  }

  private async persist(): Promise<void> {
    try {
      const dir = path.dirname(this.filePath);
      await fs.mkdir(dir, { recursive: true });
      const payload: TrackerFileSchema = {
        version: 1,
        updatedAt: new Date().toISOString(),
        records: this.records,
      };
      const tmpPath = `${this.filePath}.tmp`;
      await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), 'utf-8');
      await fs.rename(tmpPath, this.filePath);
    } catch {
      // Non-fatal: keep in-memory state if local disk write fails.
    }
  }
}
