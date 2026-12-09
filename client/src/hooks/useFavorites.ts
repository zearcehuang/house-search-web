import { useCallback, useEffect, useState } from 'react';
import type { Listing } from '../types/housing';

const FAVORITES_KEY = 'house-search:favorite-listings:v1';
const MAX_COMPARE_ITEMS = 4;

function loadSavedListings(): Listing[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Listing[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<Listing[]>(() => loadSavedListings());
  const [compareItems, setCompareItems] = useState<Listing[]>([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage errors
    }
  }, [favorites]);

  const isFavorite = useCallback(
    (id: string) => favorites.some((item) => item.id === id),
    [favorites]
  );

  const toggleFavorite = useCallback((listing: Listing) => {
    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === listing.id);
      if (exists) return prev.filter((item) => item.id !== listing.id);
      return [listing, ...prev];
    });
  }, []);

  const isComparing = useCallback(
    (id: string) => compareItems.some((item) => item.id === id),
    [compareItems]
  );

  const toggleCompare = useCallback((listing: Listing) => {
    setCompareItems((prev) => {
      const exists = prev.some((item) => item.id === listing.id);
      if (exists) return prev.filter((item) => item.id !== listing.id);
      if (prev.length >= MAX_COMPARE_ITEMS) return prev;
      return [...prev, listing];
    });
  }, []);

  const clearCompare = useCallback(() => setCompareItems([]), []);

  return {
    favorites,
    isFavorite,
    toggleFavorite,
    compareItems,
    isComparing,
    toggleCompare,
    clearCompare,
    maxCompareItems: MAX_COMPARE_ITEMS,
  };
}
