"use client";
import {
  Line,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { AnalysisSnapshot } from "@/types/analysis";

export function ActivityChart({ snapshot }: { snapshot: AnalysisSnapshot }) {
  const data = snapshot.data.months.map((item) => ({
    month: new Date(Date.UTC(snapshot.year, item.month - 1)).toLocaleString(
      "en",
      { month: "short", timeZone: "UTC" },
    ),
    records: item.count || null,
    count: item.count,
  }));
  return (
    <figure className="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-7">
      <figcaption className="mb-3 text-xl">
        The rhythm of your records
      </figcaption>
      <p className="mb-6 leading-7 text-muted-foreground">
        Dated records by month. Gaps mean no source records, not no activity.
        Counts do not measure productivity or well-being.
      </p>
      <div className="h-64 min-w-0" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart
            data={data}
            margin={{ top: 15, right: 15, bottom: 0, left: -20 }}
          >
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="month"
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                background: "var(--card)",
                borderColor: "var(--border)",
                color: "var(--foreground)",
              }}
            />
            <Line
              type="linear"
              dataKey="records"
              name="Dated records"
              stroke="var(--primary)"
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-4">
        <summary className="min-h-11 cursor-pointer py-3 text-primary">
          Read chart data
        </summary>
        <table className="w-full text-left">
          <caption className="sr-only">
            Monthly dated record counts for {snapshot.year}
          </caption>
          <thead>
            <tr>
              <th className="py-2" scope="col">
                Month
              </th>
              <th scope="col">Records</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.month} className="border-t border-border">
                <th className="py-2 font-normal" scope="row">
                  {item.month}
                </th>
                <td>{item.count || "No records"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
