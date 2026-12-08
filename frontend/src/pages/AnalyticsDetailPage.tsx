import { BreakdownTable } from "../components/BreakdownTable";
import {
  CategoryBarChartCard,
  CityBarChartCard,
  SourceDonutChartCard,
} from "../components/ChartsSection";
import { ErrorBanner } from "../components/ErrorBanner";
import type { BreakdownItem } from "../types/listing";

interface AnalyticsDetailPageProps {
  mode: "cities" | "categories" | "sources";
  items: BreakdownItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onDrillDown: (value: string) => void;
}

export function AnalyticsDetailPage({
  mode,
  items,
  loading,
  error,
  onRetry,
  onDrillDown,
}: AnalyticsDetailPageProps) {
  const config = {
    cities: {
      chartTitle: "Businesses by City",
      chartSubtitle: "Explore business listings across cities.",
      tableTitle: "Businesses by City",
      dimension: "City",
    },
    categories: {
      chartTitle: "Businesses by Category",
      chartSubtitle: "Explore listings across business categories.",
      tableTitle: "Businesses by Category",
      dimension: "Category",
    },
    sources: {
      chartTitle: "Listings by Source",
      chartSubtitle: "See how listings are distributed by source.",
      tableTitle: "Listings by Source",
      dimension: "Source",
    },
  }[mode];

  return (
    <div className="space-y-6">
      {error && <ErrorBanner message={error} onRetry={onRetry} />}

      {mode === "cities" && (
        <CityBarChartCard
          title={config.chartTitle}
          subtitle={config.chartSubtitle}
          data={items}
          loading={loading}
          heightClass="h-80"
        />
      )}
      {mode === "categories" && (
        <CategoryBarChartCard
          title={config.chartTitle}
          subtitle={config.chartSubtitle}
          data={items}
          loading={loading}
          heightClass="h-80"
        />
      )}
      {mode === "sources" && (
        <SourceDonutChartCard
          title={config.chartTitle}
          subtitle={config.chartSubtitle}
          data={items}
          loading={loading}
          heightClass="h-80"
        />
      )}

      <BreakdownTable
        title={config.tableTitle}
        dimensionLabel={config.dimension}
        items={items}
        loading={loading}
        onSelectValue={onDrillDown}
      />
    </div>
  );
}
