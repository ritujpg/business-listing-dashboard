export interface Listing {
  id: number;
  business_name: string;
  category: string;
  city: string;
  address: string | null;
  phone: string | null;
  source: string;
  created_at: string;
}

export interface DashboardSummary {
  total_businesses: number;
  total_cities: number;
  total_categories: number;
  total_sources: number;
}

export interface BreakdownItem {
  name: string;
  count: number;
}

export interface PaginatedListingsResponse {
  items: Listing[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ListingsQueryParams {
  page: number;
  page_size: number;
  search?: string;
  city?: string;
  category?: string;
  source?: string;
}

export interface HealthResponse {
  status: string;
  service: string;
}
