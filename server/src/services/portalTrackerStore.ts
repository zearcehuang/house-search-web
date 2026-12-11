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
const PERSIST_DEBOUNCE_MS = 1500;

export interface TrackerEvaluation {
  readonly isNew: boolean;
  readonly isPriceDropped: boolean;
  readonly priceDropAmount: number;
  readonly firstSeenAt: string;
  readonly lastSeenAt: string;
}

/**
 * Local JSON file store for tracking first-seen timestamps and price drops across portal scans.
 * Disk writes are asynchronously debounced so scans never block on file I/O.
 */
export class PortalTrackerStore {
  private readonly filePath: string;
  private records: Record<string, TrackedListingRecord> = {};
  private loaded = false;
  private dirty = false;
  private persistTimer: ReturnType<typeof setTimeout> | null = null;
  private activeWrite: Promise<void> | null = null;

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
    let mutated = false;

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
        mutated = true;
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

      const mergedPortals = Array.from(new Set([...existing.seenPortals, ...entry.portalIds]));
      const portalsChanged = mergedPortals.length !== existing.seenPortals.length;
      const priceChanged = entry.price !== existing.latestPrice;

      if (portalsChanged || priceChanged || nowMs - Date.parse(existing.lastSeenAt) > 60_000) {
        this.records[entry.dedupeKey] = {
          dedupeKey: entry.dedupeKey,
          firstSeenAt: existing.firstSeenAt,
          lastSeenAt: nowIso,
          initialPrice: existing.initialPrice,
          previousPrice,
          latestPrice: entry.price,
          seenPortals: mergedPortals,
        };
        mutated = true;
      }

      evaluations.set(entry.dedupeKey, {
        isNew,
        isPriceDropped: dropAmount > 0,
        priceDropAmount: dropAmount,
        firstSeenAt: existing.firstSeenAt,
        lastSeenAt: nowIso,
      });
    }

    if (mutated) {
      this.dirty = true;
      this.schedulePersist();
    }

    return evaluations;
  }

  private schedulePersist(): void {
    if (this.persistTimer !== null) return;
    this.persistTimer = setTimeout(() => {
      this.persistTimer = null;
      void this.flush();
    }, PERSIST_DEBOUNCE_MS);
    this.persistTimer.unref?.();
  }

  async flush(): Promise<void> {
    if (this.persistTimer !== null) {
      clearTimeout(this.persistTimer);
      this.persistTimer = null;
    }
    if (!this.dirty) return;
    if (this.activeWrite) {
      await this.activeWrite;
      if (!this.dirty) return;
    }

    this.dirty = false;
    const writePromise = this.persistNow().finally(() => {
      if (this.activeWrite === writePromise) {
        this.activeWrite = null;
      }
    });
    this.activeWrite = writePromise;
    await writePromise;
  }

  private async persistNow(): Promise<void> {
    try {
      const dir = path.dirname(this.filePath);
      await fs.mkdir(dir, { recursive: true });
      const payload: TrackerFileSchema = {
        version: 1,
        updatedAt: new Date().toISOString(),
        records: this.records,
      };
      const tmpPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tmpPath, JSON.stringify(payload), 'utf-8');
      await fs.rename(tmpPath, this.filePath);
    } catch {
      // Non-fatal: keep in-memory state if local disk write fails.
    }
  }
}
