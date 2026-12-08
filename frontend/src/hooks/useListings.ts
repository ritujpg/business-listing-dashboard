import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { fetchListings, getApiErrorMessage } from "../services/api";
import type { Listing } from "../types/listing";

export interface ListingFilters {
  search: string;
  city: string;
  category: string;
  source: string;
  page: number;
  pageSize: number;
}

interface ListingsState {
  items: Listing[];
  total: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
}

export function useListings(filters: ListingFilters) {
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);
  const [reloadTick, setReloadTick] = useState(0);
  const [state, setState] = useState<ListingsState>({
    items: [],
    total: 0,
    totalPages: 0,
    loading: true,
    error: null,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [filters.search]);

  const refresh = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setState((prev) => ({ ...prev, loading: true, error: null }));

    fetchListings(
      {
        page: filters.page,
        page_size: filters.pageSize,
        search: debouncedSearch,
        city: filters.city,
        category: filters.category,
        source: filters.source,
      },
      controller.signal
    )
      .then((data) => {
        setState({
          items: data.items,
          total: data.total,
          totalPages: data.total_pages,
          loading: false,
          error: null,
        });
      })
      .catch((error) => {
        if (axios.isCancel(error)) {
          return;
        }
        setState((prev) => ({
          ...prev,
          loading: false,
          error: getApiErrorMessage(error),
        }));
      });

    return () => controller.abort();
  }, [
    filters.page,
    filters.pageSize,
    filters.city,
    filters.category,
    filters.source,
    debouncedSearch,
    reloadTick,
  ]);

  return {
    ...state,
    refresh,
  };
}
