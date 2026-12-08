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
      return "Request cancelled";
    }
    const detail = (error.response?.data as { detail?: string } | undefined)?.detail;
    if (detail) {
      return detail;
    }
    if (error.response) {
      return `Server returned HTTP ${error.response.status}`;
    }
    if (error.request) {
      return "Unable to reach the FastAPI server. Please verify it is running.";
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected error occurred.";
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
