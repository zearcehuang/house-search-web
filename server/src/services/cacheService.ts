// Lightweight in-memory LRU + Stale-While-Revalidate (SWR) cache with in-flight request deduplication.

interface CacheEntry<T> {
  readonly value: T;
  readonly freshUntil: number;
  readonly staleUntil: number;
}

export interface SwrFetchOptions {
  readonly freshTtlSeconds: number;
  readonly staleTtlSeconds: number;
  readonly forceRefresh?: boolean;
  readonly shouldCache?: (value: unknown) => boolean;
}

export interface SwrFetchResult<T> {
  readonly value: T;
  readonly cached: boolean;
  readonly stale: boolean;
}

export class TtlCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly inFlight = new Map<string, Promise<unknown>>();
  private readonly maxEntries: number;

  constructor(maxEntries = 1000) {
    this.maxEntries = maxEntries;
  }

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() > entry.freshUntil) {
      if (Date.now() > entry.staleUntil) {
        this.store.delete(key);
      }
      return undefined;
    }

    // Refresh insertion order for lightweight LRU eviction.
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  getWithSwr<T>(key: string): { readonly value: T; readonly stale: boolean } | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    const now = Date.now();
    if (now > entry.staleUntil) {
      this.store.delete(key);
      return undefined;
    }

    this.store.delete(key);
    this.store.set(key, entry);
    return {
      value: entry.value as T,
      stale: now > entry.freshUntil,
    };
  }

  set<T>(key: string, value: T, ttlSeconds: number, staleTtlSeconds = 0): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    const now = Date.now();
    const freshUntil = now + ttlSeconds * 1000;
    const staleUntil = freshUntil + Math.max(0, staleTtlSeconds) * 1000;
    this.store.set(key, { value, freshUntil, staleUntil });
  }

  /**
   * Returns fresh cached data immediately, returns stale cached data while triggering
   * a background revalidation, or coalesces concurrent in-flight fetches on cache miss.
   */
  async getOrFetchSwr<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: SwrFetchOptions
  ): Promise<SwrFetchResult<T>> {
    if (!options.forceRefresh) {
      const hit = this.getWithSwr<T>(key);
      if (hit) {
        if (hit.stale) {
          this.triggerBackgroundRevalidate(key, fetcher, options);
        }
        return { value: hit.value, cached: true, stale: hit.stale };
      }
    }

    const value = await this.coalescedFetch(key, fetcher, options);
    return { value, cached: false, stale: false };
  }

  private triggerBackgroundRevalidate<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: SwrFetchOptions
  ): void {
    if (this.inFlight.has(key)) return;
    void this.coalescedFetch(key, fetcher, options).catch(() => {
      // Background revalidation errors are non-fatal; keep serving stale until expiry.
    });
  }

  private coalescedFetch<T>(
    key: string,
    fetcher: () => Promise<T>,
    options: SwrFetchOptions
  ): Promise<T> {
    const existing = this.inFlight.get(key) as Promise<T> | undefined;
    if (existing) return existing;

    const promise = fetcher()
      .then((result) => {
        const allowCache = options.shouldCache ? options.shouldCache(result) : true;
        if (allowCache) {
          this.set(key, result, options.freshTtlSeconds, options.staleTtlSeconds);
        }
        return result;
      })
      .finally(() => {
        if (this.inFlight.get(key) === promise) {
          this.inFlight.delete(key);
        }
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
  }

  size(): number {
    return this.store.size;
  }
}
