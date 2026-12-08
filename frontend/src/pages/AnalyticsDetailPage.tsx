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
      chartTitle: "City-wise Business Listings",
      chartSubtitle: "Distribution of verified businesses across cities",
      tableTitle: "City Breakdown",
      dimension: "City",
    },
    categories: {
      chartTitle: "Category-wise Business Listings",
      chartSubtitle: "Distribution of verified businesses across categories",
      tableTitle: "Category Breakdown",
      dimension: "Category",
    },
    sources: {
      chartTitle: "Source-wise Business Listings",
      chartSubtitle: "Share of records collected from each directory source",
      tableTitle: "Source Breakdown",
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
