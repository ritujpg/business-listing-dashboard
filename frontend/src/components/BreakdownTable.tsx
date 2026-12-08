import { ArrowUpRight } from "lucide-react";
import type { BreakdownItem } from "../types/listing";

interface BreakdownTableProps {
  title: string;
  dimensionLabel: string;
  items: BreakdownItem[];
  loading: boolean;
  onSelectValue?: (value: string) => void;
}

export function BreakdownTable({
  title,
  dimensionLabel,
  items,
  loading,
  onSelectValue,
}: BreakdownTableProps) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const dimensionPlural =
    dimensionLabel === "City"
      ? "cities"
      : dimensionLabel === "Category"
        ? "categories"
        : "sources";

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {total.toLocaleString()} total businesses across {items.length}{" "}
            {dimensionPlural}
          </p>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-9 rounded bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">
          No businesses to show yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5 w-14">#</th>
                <th className="py-3 px-5">{dimensionLabel}</th>
                <th className="py-3 px-5 text-right">Businesses</th>
                <th className="py-3 px-5 w-48">Share</th>
                {onSelectValue && <th className="py-3 px-5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {items.map((item, idx) => {
                const share = total > 0 ? (item.count / total) * 100 : 0;
                return (
                  <tr
                    key={item.name}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-5 text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-5 font-medium text-slate-900">
                      {item.name}
                    </td>
                    <td className="py-3 px-5 text-right font-semibold text-slate-800 tabular-nums">
                      {item.count.toLocaleString()}
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-full"
                            style={{ width: `${Math.max(share, 2)}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 w-12 text-right tabular-nums">
                          {share.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    {onSelectValue && (
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectValue(item.name)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                        >
                          View listings
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
