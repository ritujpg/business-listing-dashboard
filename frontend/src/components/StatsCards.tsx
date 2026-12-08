import { Building2, Globe2, MapPin, Tags } from "lucide-react";
import type { DashboardSummary } from "../types/listing";

interface StatsCardsProps {
  summary: DashboardSummary | null;
  loading: boolean;
}

export function StatsCards({ summary, loading }: StatsCardsProps) {
  const cards = [
    {
      label: "Total Businesses",
      value: summary?.total_businesses,
      description: "Businesses in your directory",
      icon: Building2,
      accent: "bg-blue-50 text-blue-600 border-blue-100",
    },
    {
      label: "Total Cities",
      value: summary?.total_cities,
      description: "Active metropolitan markets",
      icon: MapPin,
      accent: "bg-emerald-50 text-emerald-600 border-emerald-100",
    },
    {
      label: "Total Categories",
      value: summary?.total_categories,
      description: "Distinct business verticals",
      icon: Tags,
      accent: "bg-indigo-50 text-indigo-600 border-indigo-100",
    },
    {
      label: "Listing Sources",
      value: summary?.total_sources,
      description: "Sources represented in your listings",
      icon: Globe2,
      accent: "bg-amber-50 text-amber-600 border-amber-100",
    },
  ];

  return (
    <section
      aria-label="Dashboard summary metrics"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-start justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {card.label}
              </p>
              {loading && summary === null ? (
                <div className="h-8 w-24 mt-2 rounded bg-slate-100 animate-pulse" />
              ) : (
                <p className="text-2xl font-bold text-slate-900 mt-1.5 tabular-nums">
                  {typeof card.value === "number"
                    ? card.value.toLocaleString()
                    : "--"}
                </p>
              )}
              <p className="text-xs text-slate-500 mt-1.5 truncate">
                {card.description}
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${card.accent}`}
            >
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </section>
  );
}
