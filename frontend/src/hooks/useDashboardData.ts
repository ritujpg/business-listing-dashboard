import { useCallback, useEffect, useState } from "react";
import {
  fetchCategoryCounts,
  fetchCityCounts,
  fetchDashboardSummary,
  fetchSourceCounts,
  getApiErrorMessage,
} from "../services/api";
import type { BreakdownItem, DashboardSummary } from "../types/listing";

interface DashboardState {
  summary: DashboardSummary | null;
  cityCounts: BreakdownItem[];
  categoryCounts: BreakdownItem[];
  sourceCounts: BreakdownItem[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

export function useDashboardData() {
  const [state, setState] = useState<DashboardState>({
    summary: null,
    cityCounts: [],
    categoryCounts: [],
    sourceCounts: [],
    loading: true,
    error: null,
    lastUpdated: null,
  });

  const loadDashboardData = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const [summary, cityCounts, categoryCounts, sourceCounts] =
        await Promise.all([
          fetchDashboardSummary(),
          fetchCityCounts(),
          fetchCategoryCounts(),
          fetchSourceCounts(),
        ]);

      setState({
        summary,
        cityCounts,
        categoryCounts,
        sourceCounts,
        loading: false,
        error: null,
        lastUpdated: new Date(),
      });
    } catch (error) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: getApiErrorMessage(error),
      }));
    }
  }, []);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  return {
    ...state,
    refresh: loadDashboardData,
  };
}
