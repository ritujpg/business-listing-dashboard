import { lazy, Suspense, useState } from "react";
import { Header } from "./components/Header";
import { Sidebar, type NavSection } from "./components/Sidebar";
import { useDashboardData } from "./hooks/useDashboardData";
import { useListings, type ListingFilters } from "./hooks/useListings";

const AnalyticsDetailPage = lazy(() =>
  import("./pages/AnalyticsDetailPage").then(({ AnalyticsDetailPage }) => ({
    default: AnalyticsDetailPage,
  }))
);
const ListingsPage = lazy(() =>
  import("./pages/ListingsPage").then(({ ListingsPage }) => ({
    default: ListingsPage,
  }))
);
const OverviewPage = lazy(() =>
  import("./pages/OverviewPage").then(({ OverviewPage }) => ({
    default: OverviewPage,
  }))
);
const SettingsPage = lazy(() =>
  import("./pages/SettingsPage").then(({ SettingsPage }) => ({
    default: SettingsPage,
  }))
);

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: "Overview",
    subtitle: "Your business directory at a glance.",
  },
  listings: {
    title: "Browse Listings",
    subtitle: "Explore, search and filter business listings across cities and categories.",
  },
  sources: {
    title: "Listings by Source",
    subtitle: "Compare listings across their directory sources.",
  },
  cities: {
    title: "Explore by City",
    subtitle: "Discover businesses across the markets you serve.",
  },
  categories: {
    title: "Businesses by Category",
    subtitle: "Compare coverage across business categories.",
  },
  settings: {
    title: "Preferences",
    subtitle: "Choose how business listings appear in your dashboard.",
  },
};

function App() {
  const [activeSection, setActiveSection] = useState<NavSection>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [defaultPageSize, setDefaultPageSize] = useState(10);

  const [filters, setFilters] = useState<ListingFilters>({
    search: "",
    city: "",
    category: "",
    source: "",
    page: 1,
    pageSize: 10,
  });

  const dashboard = useDashboardData();
  const listings = useListings(filters);

  const handleFilterChange = (patch: Partial<ListingFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters({
      search: "",
      city: "",
      category: "",
      source: "",
      page: 1,
      pageSize: defaultPageSize,
    });
  };

  const handleChangeDefaultPageSize = (size: number) => {
    setDefaultPageSize(size);
    setFilters((prev) => ({ ...prev, pageSize: size, page: 1 }));
  };

  const handleRefreshAll = () => {
    void dashboard.refresh();
    listings.refresh();
  };

  const handleDrillDown = (
    dimension: "city" | "category" | "source",
    value: string
  ) => {
    setFilters({
      search: "",
      city: dimension === "city" ? value : "",
      category: dimension === "category" ? value : "",
      source: dimension === "source" ? value : "",
      page: 1,
      pageSize: defaultPageSize,
    });
    setActiveSection("listings");
  };

  const meta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onRefresh={handleRefreshAll}
          refreshing={dashboard.loading || listings.loading}
          totalBusinesses={dashboard.summary?.total_businesses}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Suspense
            fallback={
              <div
                role="status"
                className="min-h-64 flex items-center justify-center text-sm text-slate-500"
              >
                Loading your view...
              </div>
            }
          >
            {activeSection === "overview" && (
              <OverviewPage
                summary={dashboard.summary}
                cityCounts={dashboard.cityCounts}
                categoryCounts={dashboard.categoryCounts}
                sourceCounts={dashboard.sourceCounts}
                dashboardLoading={dashboard.loading}
                dashboardError={dashboard.error}
                onRetryDashboard={() => void dashboard.refresh()}
                listings={listings.items}
                listingsTotal={listings.total}
                listingsTotalPages={listings.totalPages}
                listingsLoading={listings.loading}
                listingsError={listings.error}
                filters={filters}
                onFilterChange={handleFilterChange}
                onResetFilters={handleResetFilters}
                onRetryListings={listings.refresh}
              />
            )}

            {activeSection === "listings" && (
              <ListingsPage
                listings={listings.items}
                total={listings.total}
                totalPages={listings.totalPages}
                loading={listings.loading}
                error={listings.error}
                filters={filters}
                cityCounts={dashboard.cityCounts}
                categoryCounts={dashboard.categoryCounts}
                sourceCounts={dashboard.sourceCounts}
                onFilterChange={handleFilterChange}
                onResetFilters={handleResetFilters}
                onRetry={listings.refresh}
              />
            )}

            {activeSection === "cities" && (
              <AnalyticsDetailPage
                mode="cities"
                items={dashboard.cityCounts}
                loading={dashboard.loading}
                error={dashboard.error}
                onRetry={() => void dashboard.refresh()}
                onDrillDown={(val) => handleDrillDown("city", val)}
              />
            )}

            {activeSection === "categories" && (
              <AnalyticsDetailPage
                mode="categories"
                items={dashboard.categoryCounts}
                loading={dashboard.loading}
                error={dashboard.error}
                onRetry={() => void dashboard.refresh()}
                onDrillDown={(val) => handleDrillDown("category", val)}
              />
            )}

            {activeSection === "sources" && (
              <AnalyticsDetailPage
                mode="sources"
                items={dashboard.sourceCounts}
                loading={dashboard.loading}
                error={dashboard.error}
                onRetry={() => void dashboard.refresh()}
                onDrillDown={(val) => handleDrillDown("source", val)}
              />
            )}

            {activeSection === "settings" && (
              <SettingsPage
                defaultPageSize={defaultPageSize}
                onChangeDefaultPageSize={handleChangeDefaultPageSize}
                summary={dashboard.summary}
              />
            )}
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export default App;
