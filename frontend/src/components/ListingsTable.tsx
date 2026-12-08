import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
  Phone,
  RotateCcw,
  Search,
} from "lucide-react";
import type { BreakdownItem, Listing } from "../types/listing";
import type { ListingFilters } from "../hooks/useListings";

interface ListingsTableProps {
  items: Listing[];
  total: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  filters: ListingFilters;
  cityOptions: BreakdownItem[];
  categoryOptions: BreakdownItem[];
  sourceOptions: BreakdownItem[];
  onFilterChange: (patch: Partial<ListingFilters>) => void;
  onResetFilters: () => void;
  onRetry: () => void;
  title?: string;
  subtitle?: string;
}

export function ListingsTable({
  items,
  total,
  totalPages,
  loading,
  error,
  filters,
  cityOptions,
  categoryOptions,
  sourceOptions,
  onFilterChange,
  onResetFilters,
  onRetry,
  title = "Business Listings Directory",
  subtitle = "Explore, search and filter business listings across cities and categories.",
}: ListingsTableProps) {
  const hasActiveFilters = Boolean(
    filters.search || filters.city || filters.category || filters.source
  );

  const startIndex =
    total === 0 ? 0 : (filters.page - 1) * filters.pageSize + 1;
  const endIndex = Math.min(filters.page * filters.pageSize, total);

  return (
    <section
      aria-label="Business listings table"
      className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden"
    >
      {/* Header & Controls */}
      <div className="p-5 border-b border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear filters
            </button>
          )}
        </div>

        {/* Search & Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) =>
                onFilterChange({ search: e.target.value, page: 1 })
              }
              placeholder="Search business name, address, or category..."
              aria-label="Search business listings"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={filters.city}
              onChange={(e) =>
                onFilterChange({ city: e.target.value, page: 1 })
              }
              aria-label="Filter by city"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="">All Cities</option>
              {cityOptions.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={filters.category}
              onChange={(e) =>
                onFilterChange({ category: e.target.value, page: 1 })
              }
              aria-label="Filter by category"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="">All Categories</option>
              {categoryOptions.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={filters.source}
              onChange={(e) =>
                onFilterChange({ source: e.target.value, page: 1 })
              }
              aria-label="Filter by source"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            >
              <option value="">All Sources</option>
              {sourceOptions.map((src) => (
                <option key={src.name} value={src.name}>
                  {src.name} ({src.count})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table Content / States */}
      {error ? (
        <div className="p-10 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 mx-auto flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900">
              Something went wrong.
            </p>
            <p className="text-xs text-slate-500 mt-1">{error}</p>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : loading && items.length === 0 ? (
        <div className="p-6 space-y-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-11 rounded-lg bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center space-y-3">
          <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <Inbox className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900">
              No business listings found
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {hasActiveFilters
                ? "Try clearing or adjusting your search and filter criteria."
                : "No business listings are available yet."}
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="relative">
          {loading && (
            <div className="absolute inset-x-0 top-0 h-0.5 bg-blue-100 overflow-hidden">
              <div className="w-1/3 h-full bg-blue-600 animate-pulse" />
            </div>
          )}

          {/* Desktop / Tablet Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-5">Business Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Address</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((listing) => (
                  <tr
                    key={listing.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-medium text-slate-900 max-w-60">
                      <span className="line-clamp-2">{listing.business_name}</span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        {listing.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {listing.city}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-72">
                      {listing.address ? (
                        <span className="line-clamp-2 text-xs leading-relaxed">
                          {listing.address}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Not listed</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                      {listing.phone ? (
                        <span className="inline-flex items-center gap-1 text-slate-700 tabular-nums">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {listing.phone}
                        </span>
                      ) : (
                        <span className="text-slate-400">Unavailable</span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          listing.source === "Sulekha"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {listing.source}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="md:hidden divide-y divide-slate-100">
            {items.map((listing) => (
              <div key={listing.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {listing.business_name}
                  </h3>
                  <span
                    className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      listing.source === "Sulekha"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {listing.source}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                    {listing.category}
                  </span>
                  <span>•</span>
                  <span>{listing.city}</span>
                </div>
                <p className="text-xs text-slate-500">
                  {listing.address || "Address not listed"}
                </p>
                <p className="text-xs text-slate-500">
                  Phone: {listing.phone || "Unavailable"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-600">
        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            Showing <strong className="text-slate-900">{startIndex}</strong>–
            <strong className="text-slate-900">{endIndex}</strong> of{" "}
            <strong className="text-slate-900">{total.toLocaleString()}</strong>{" "}
            listings
          </span>
          <select
            value={filters.pageSize}
            onChange={(e) =>
              onFilterChange({ pageSize: Number(e.target.value), page: 1 })
            }
            aria-label="Rows per page"
            className="px-2 py-1 bg-white border border-slate-200 rounded-md text-xs text-slate-700 focus:outline-none"
          >
            <option value={10}>10 / page</option>
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="tabular-nums text-slate-500 mr-1">
            Page {totalPages === 0 ? 0 : filters.page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={filters.page <= 1 || loading}
            onClick={() => onFilterChange({ page: filters.page - 1 })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <button
            type="button"
            disabled={filters.page >= totalPages || totalPages === 0 || loading}
            onClick={() => onFilterChange({ page: filters.page + 1 })}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
