import { ListingsTable } from "../components/ListingsTable";
import type { ListingFilters } from "../hooks/useListings";
import type { BreakdownItem, Listing } from "../types/listing";

interface ListingsPageProps {
  listings: Listing[];
  total: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  filters: ListingFilters;
  cityCounts: BreakdownItem[];
  categoryCounts: BreakdownItem[];
  sourceCounts: BreakdownItem[];
  onFilterChange: (patch: Partial<ListingFilters>) => void;
  onResetFilters: () => void;
  onRetry: () => void;
}

export function ListingsPage({
  listings,
  total,
  totalPages,
  loading,
  error,
  filters,
  cityCounts,
  categoryCounts,
  sourceCounts,
  onFilterChange,
  onResetFilters,
  onRetry,
}: ListingsPageProps) {
  return (
    <div className="space-y-4">
      <ListingsTable
        items={listings}
        total={total}
        totalPages={totalPages}
        loading={loading}
        error={error}
        filters={filters}
        cityOptions={cityCounts}
        categoryOptions={categoryCounts}
        sourceOptions={sourceCounts}
        onFilterChange={onFilterChange}
        onResetFilters={onResetFilters}
        onRetry={onRetry}
        title="All Business Listings"
        subtitle="Browse, search, and filter every validated business record from MySQL"
      />
    </div>
  );
}
