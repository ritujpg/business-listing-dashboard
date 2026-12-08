import { useEffect, useState } from "react";
import { CheckCircle2, Database, Globe, Server, XCircle } from "lucide-react";
import { API_BASE_URL, fetchApiHealth } from "../services/api";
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
          <Server className="w-5 h-5 text-slate-700" />
          <h2 className="text-sm font-semibold text-slate-900">
            API & Environment Configuration
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Globe className="w-3.5 h-3.5" />
              Backend Base URL
            </div>
            <p className="text-sm font-mono text-slate-900 mt-1.5 break-all">
              {API_BASE_URL}
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Database className="w-3.5 h-3.5" />
              FastAPI Service Status
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-sm font-medium">
              {healthStatus === "checking" && (
                <span className="text-slate-500">Checking connection...</span>
              )}
              {healthStatus === "online" && (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Connected (HTTP 200)</span>
                </>
              )}
              {healthStatus === "offline" && (
                <>
                  <XCircle className="w-4 h-4 text-red-600" />
                  <span className="text-red-700">Unreachable</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Display Preferences
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure client-side table pagination defaults (UI preferences).
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div>
            <p className="text-sm font-medium text-slate-800">
              Default listings per page
            </p>
            <p className="text-xs text-slate-500">
              Controls how many business records load per page in the directory table.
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
            Dataset Snapshot
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Currently tracking {summary.total_businesses.toLocaleString()} listings
            across {summary.total_cities} cities, {summary.total_categories}{" "}
            categories, and {summary.total_sources} directory sources.
          </p>
        </div>
      )}
    </div>
  );
}
