import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { streamScanPortals } from '../api/portalApi';
import type { SearchFilters } from '../types/housing';
import type { PortalScanResponse } from '../types/portal';

const DEFAULT_MAX_PAGES = 3;
const LOAD_MORE_STEP = 2;
const MAX_ALLOWED_PAGES = 8;
const UPSTREAM_RESCAN_DEBOUNCE_MS = 250;

function buildUpstreamSignature(f: SearchFilters): string {
  return JSON.stringify({
    cityCode: f.cityCode,
    postCode: f.postCode,
    rooms: [...f.rooms].sort((a, b) => a - b),
    minPrice: f.minPrice,
    maxPrice: f.maxPrice,
    hasParking: f.hasParking,
    portals: [...f.portals].sort(),
    excludeNonResidential: f.excludeNonResidential,
    source: f.source,
  });
}

export function usePortalStreamScan(filters: SearchFilters) {
  const [scanResponse, setScanResponse] = useState<PortalScanResponse | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [maxPages, setMaxPages] = useState(DEFAULT_MAX_PAGES);

  const scanSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const hasMountedRef = useRef(false);
  const latestFiltersRef = useRef(filters);
  latestFiltersRef.current = filters;

  const upstreamSignature = useMemo(() => buildUpstreamSignature(filters), [filters]);
  const lastSignatureRef = useRef(upstreamSignature);

  const runScan = useCallback(
    async (
      targetFilters: SearchFilters,
      options: { readonly forceRefresh?: boolean; readonly pages?: number; readonly isMore?: boolean } = {}
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const seq = ++scanSeqRef.current;
      const pages = Math.min(MAX_ALLOWED_PAGES, Math.max(1, options.pages ?? DEFAULT_MAX_PAGES));

      setIsScanning(true);
      setIsLoadingMore(Boolean(options.isMore));
      setScanError(null);

      try {
        const finalData = await streamScanPortals(targetFilters, {
          maxPages: pages,
          forceRefresh: options.forceRefresh ?? false,
          signal: controller.signal,
          onUpdate: (snapshot) => {
            if (seq !== scanSeqRef.current || controller.signal.aborted) return;
            setScanResponse(snapshot);
          },
        });
        if (seq !== scanSeqRef.current || controller.signal.aborted) return;
        setScanResponse(finalData);
      } catch (err) {
        if (controller.signal.aborted || seq !== scanSeqRef.current) return;
        setScanError(err instanceof Error ? err.message : '無法完成多平台掃描');
      } finally {
        if (seq === scanSeqRef.current) {
          setIsScanning(false);
          setIsLoadingMore(false);
        }
      }
    },
    []
  );

  // Trigger immediate stream on mount, and debounced stream only when upstream-relevant filters change.
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      lastSignatureRef.current = upstreamSignature;
      void runScan(latestFiltersRef.current, { pages: DEFAULT_MAX_PAGES });
      return;
    }

    if (upstreamSignature !== lastSignatureRef.current) {
      lastSignatureRef.current = upstreamSignature;
      setMaxPages(DEFAULT_MAX_PAGES);
    }

    const timer = window.setTimeout(() => {
      void runScan(latestFiltersRef.current, { pages: DEFAULT_MAX_PAGES });
    }, UPSTREAM_RESCAN_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [upstreamSignature, runScan]);

  // Abort any in-flight SSE stream on unmount.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const triggerScan = useCallback(
    (forceRefresh = false, overridePatch?: Partial<SearchFilters>) => {
      const merged: SearchFilters = overridePatch
        ? { ...latestFiltersRef.current, ...overridePatch }
        : latestFiltersRef.current;
      void runScan(merged, { forceRefresh, pages: maxPages });
    },
    [runScan, maxPages]
  );

  const loadMorePages = useCallback(() => {
    if (isScanning || maxPages >= MAX_ALLOWED_PAGES) return;
    const nextPages = Math.min(MAX_ALLOWED_PAGES, maxPages + LOAD_MORE_STEP);
    setMaxPages(nextPages);
    void runScan(latestFiltersRef.current, { pages: nextPages, isMore: true });
  }, [isScanning, maxPages, runScan]);

  const progressPercent = useMemo(() => {
    if (!isScanning) return 100;
    const completed = scanResponse?.completedTasks ?? 0;
    const total = scanResponse?.totalTasks ?? 0;
    if (total <= 0) return 15;
    return Math.min(95, Math.max(15, Math.round((completed / total) * 100)));
  }, [isScanning, scanResponse?.completedTasks, scanResponse?.totalTasks]);

  const canLoadMore = Boolean(
    scanResponse?.hasMorePages && maxPages < MAX_ALLOWED_PAGES && filters.source !== 'mock'
  );

  return {
    scanResponse,
    isScanning,
    isLoadingMore,
    scanError,
    maxPages,
    maxAllowedPages: MAX_ALLOWED_PAGES,
    canLoadMore,
    progressPercent,
    triggerScan,
    loadMorePages,
  };
}
