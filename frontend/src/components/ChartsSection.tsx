import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BreakdownItem } from "../types/listing";

const CHART_PALETTE = [
  "#2563eb",
  "#0ea5e9",
  "#10b981",
  "#6366f1",
  "#f59e0b",
  "#64748b",
];

interface ChartCardProps {
  title: string;
  subtitle: string;
  data: BreakdownItem[];
  loading: boolean;
  heightClass?: string;
}

function ChartSkeleton({ heightClass }: { heightClass: string }) {
  return (
    <div
      className={`${heightClass} w-full rounded-lg bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center`}
    >
      <div className="flex flex-col items-center gap-2">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
        <span className="text-xs text-slate-500">Loading chart...</span>
      </div>
    </div>
  );
}

function ChartEmpty({ heightClass }: { heightClass: string }) {
  return (
    <div
      className={`${heightClass} w-full rounded-lg bg-slate-50 border border-dashed border-slate-200 flex items-center justify-center`}
    >
      <p className="text-xs text-slate-500">No listings available yet.</p>
    </div>
  );
}

export function CityBarChartCard({
  title,
  subtitle,
  data,
  loading,
  heightClass = "h-72",
}: ChartCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      {loading && data.length === 0 ? (
        <ChartSkeleton heightClass={heightClass} />
      ) : data.length === 0 ? (
        <ChartEmpty heightClass={heightClass} />
      ) : (
        <div className={`${heightClass} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: "#475569", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: "#475569", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderColor: "#e2e8f0",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#0f172a",
                }}
              />
              <Bar
                dataKey="count"
                name="Businesses"
                fill="#2563eb"
                radius={[6, 6, 0, 0]}
                maxBarSize={48}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function CategoryBarChartCard({
  title,
  subtitle,
  data,
  loading,
  heightClass = "h-72",
}: ChartCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      {loading && data.length === 0 ? (
        <ChartSkeleton heightClass={heightClass} />
      ) : data.length === 0 ? (
        <ChartEmpty heightClass={heightClass} />
      ) : (
        <div className={`${heightClass} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 12, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fill: "#475569", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={110}
                tick={{ fill: "#334155", fontSize: 12 }}
                axisLine={{ stroke: "#cbd5e1" }}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderColor: "#e2e8f0",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#0f172a",
                }}
              />
              <Bar
                dataKey="count"
                name="Businesses"
                radius={[0, 6, 6, 0]}
                maxBarSize={28}
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function SourceDonutChartCard({
  title,
  subtitle,
  data,
  loading,
  heightClass = "h-72",
}: ChartCardProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
      {loading && data.length === 0 ? (
        <ChartSkeleton heightClass={heightClass} />
      ) : data.length === 0 ? (
        <ChartEmpty heightClass={heightClass} />
      ) : (
        <div className={`${heightClass} w-full`}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="count"
                nameKey="name"
                cx="50%"
                cy="46%"
                innerRadius={58}
                outerRadius={90}
                paddingAngle={3}
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderColor: "#e2e8f0",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#0f172a",
                }}
              />
              <Legend
                verticalAlign="bottom"
                height={32}
                iconType="circle"
                wrapperStyle={{ fontSize: "12px", color: "#334155" }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

interface ChartsSectionProps {
  cityCounts: BreakdownItem[];
  categoryCounts: BreakdownItem[];
  sourceCounts: BreakdownItem[];
  loading: boolean;
}

export function ChartsSection({
  cityCounts,
  categoryCounts,
  sourceCounts,
  loading,
}: ChartsSectionProps) {
  return (
    <section
      aria-label="Analytics charts"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4"
    >
      <div className="lg:col-span-5">
        <CityBarChartCard
          title="Businesses by City"
          subtitle="Compare listing coverage across cities."
          data={cityCounts}
          loading={loading}
        />
      </div>
      <div className="lg:col-span-4">
        <CategoryBarChartCard
          title="Businesses by Category"
          subtitle="Explore listings across business categories."
          data={categoryCounts}
          loading={loading}
        />
      </div>
      <div className="lg:col-span-3">
        <SourceDonutChartCard
          title="Listings by Source"
          subtitle="See how listings are distributed by source."
          data={sourceCounts}
          loading={loading}
        />
      </div>
    </section>
  );
}
