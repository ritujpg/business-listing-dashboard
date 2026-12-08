import axios from "axios";
import type {
  BreakdownItem,
  DashboardSummary,
  HealthResponse,
  ListingsQueryParams,
  PaginatedListingsResponse,
} from "../types/listing";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.code === "ERR_CANCELED") {
      return "This action was canceled.";
    }
    if (error.response && error.response.status >= 500) {
      return "The dashboard is temporarily unavailable. Please try again.";
    }
    if (error.response) {
      return "We couldn't complete that action. Please try again.";
    }
    if (error.request) {
      return "Listings are temporarily unavailable. Please try again.";
    }
  }
  return "Something went wrong. Please try again.";
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  const response = await apiClient.get<DashboardSummary>("/api/dashboard/summary");
  return response.data;
}

export async function fetchCityCounts(): Promise<BreakdownItem[]> {
  const response = await apiClient.get<BreakdownItem[]>("/api/dashboard/city-counts");
  return response.data;
}

export async function fetchCategoryCounts(): Promise<BreakdownItem[]> {
  const response = await apiClient.get<BreakdownItem[]>("/api/dashboard/category-counts");
  return response.data;
}

export async function fetchSourceCounts(): Promise<BreakdownItem[]> {
  const response = await apiClient.get<BreakdownItem[]>("/api/dashboard/source-counts");
  return response.data;
}

export async function fetchListings(
  params: ListingsQueryParams,
  signal?: AbortSignal
): Promise<PaginatedListingsResponse> {
  const cleanParams: Record<string, string | number> = {
    page: params.page,
    page_size: params.page_size,
  };
  if (params.search?.trim()) {
    cleanParams.search = params.search.trim();
  }
  if (params.city?.trim()) {
    cleanParams.city = params.city.trim();
  }
  if (params.category?.trim()) {
    cleanParams.category = params.category.trim();
  }
  if (params.source?.trim()) {
    cleanParams.source = params.source.trim();
  }

  const response = await apiClient.get<PaginatedListingsResponse>("/api/listings", {
    params: cleanParams,
    signal,
  });
  return response.data;
}

export async function fetchApiHealth(): Promise<HealthResponse> {
  const response = await apiClient.get<HealthResponse>("/health");
  return response.data;
}
