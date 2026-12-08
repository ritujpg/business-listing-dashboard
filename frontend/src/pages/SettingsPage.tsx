import { useEffect, useState } from "react";
import { Building2, CheckCircle2, XCircle } from "lucide-react";
import { fetchApiHealth } from "../services/api";
import type { DashboardSummary } from "../types/listing";

interface SettingsPageProps {
  defaultPageSize: number;
  onChangeDefaultPageSize: (size: number) => void;
  summary: DashboardSummary | null;
}

export function SettingsPage({
  defaultPageSize,
  onChangeDefaultPageSize,
  summary,
}: SettingsPageProps) {
  const [healthStatus, setHealthStatus] = useState<
    "checking" | "online" | "offline"
  >("checking");

  useEffect(() => {
    let active = true;
    fetchApiHealth()
      .then(() => {
        if (active) setHealthStatus("online");
      })
      .catch(() => {
        if (active) setHealthStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2.5">
          <Building2 className="w-5 h-5 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            Dashboard Status
          </h2>
        </div>

        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
            Dashboard availability
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-sm font-medium">
            {healthStatus === "checking" && (
              <span className="text-slate-500">Checking availability...</span>
            )}
            {healthStatus === "online" && (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span className="text-emerald-700">Available</span>
              </>
            )}
            {healthStatus === "offline" && (
              <>
                <XCircle className="w-4 h-4 text-red-600" />
                <span className="text-red-700">Temporarily unavailable</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Browsing Preferences
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose how many listings to show on each page.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div>
            <p className="text-sm font-medium text-slate-800">
              Default listings per page
            </p>
            <p className="text-xs text-slate-500">
              Choose how many listings appear on each page.
            </p>
          </div>
          <select
            value={defaultPageSize}
            onChange={(e) => onChangeDefaultPageSize(Number(e.target.value))}
            aria-label="Default rows per page"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value={10}>10 rows</option>
            <option value={20}>20 rows</option>
            <option value={50}>50 rows</option>
          </select>
        </div>
      </div>

      {summary && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-900">
            Directory Overview
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Your directory includes {summary.total_businesses.toLocaleString()} businesses
            across {summary.total_cities} cities, {summary.total_categories}{" "}
            categories, and {summary.total_sources} listing sources.
          </p>
        </div>
      )}
    </div>
  );
}
