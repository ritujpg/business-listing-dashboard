import { ChartsSection } from "../components/ChartsSection";
import { ErrorBanner } from "../components/ErrorBanner";
import { ListingsTable } from "../components/ListingsTable";
import { StatsCards } from "../components/StatsCards";
import type { ListingFilters } from "../hooks/useListings";
import type {
  BreakdownItem,
  DashboardSummary,
  Listing,
} from "../types/listing";

interface OverviewPageProps {
  summary: DashboardSummary | null;
  cityCounts: BreakdownItem[];
  categoryCounts: BreakdownItem[];
  sourceCounts: BreakdownItem[];
  dashboardLoading: boolean;
  dashboardError: string | null;
  onRetryDashboard: () => void;
  listings: Listing[];
  listingsTotal: number;
  listingsTotalPages: number;
  listingsLoading: boolean;
  listingsError: string | null;
  filters: ListingFilters;
  onFilterChange: (patch: Partial<ListingFilters>) => void;
  onResetFilters: () => void;
  onRetryListings: () => void;
}

export function OverviewPage({
  summary,
  cityCounts,
  categoryCounts,
  sourceCounts,
  dashboardLoading,
  dashboardError,
  onRetryDashboard,
  listings,
  listingsTotal,
  listingsTotalPages,
  listingsLoading,
  listingsError,
  filters,
  onFilterChange,
  onResetFilters,
  onRetryListings,
}: OverviewPageProps) {
  return (
    <div className="space-y-6">
      {dashboardError && (
        <ErrorBanner message={dashboardError} onRetry={onRetryDashboard} />
      )}

      <StatsCards summary={summary} loading={dashboardLoading} />

      <ChartsSection
        cityCounts={cityCounts}
        categoryCounts={categoryCounts}
        sourceCounts={sourceCounts}
        loading={dashboardLoading}
      />

      <ListingsTable
        items={listings}
        total={listingsTotal}
        totalPages={listingsTotalPages}
        loading={listingsLoading}
        error={listingsError}
        filters={filters}
        cityOptions={cityCounts}
        categoryOptions={categoryCounts}
        sourceOptions={sourceCounts}
        onFilterChange={onFilterChange}
        onResetFilters={onResetFilters}
        onRetry={onRetryListings}
      />
    </div>
  );
}
