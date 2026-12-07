import { Bar, BarChart, LabelList, XAxis } from "recharts";

import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import type { MonthCount } from "@/lib/stats";

const config = {
  count: { label: "Sessions", color: "var(--primary)" },
} satisfies ChartConfig;

/** Nombre de sessions par mois sur les 12 derniers mois. */
export function SessionsChart({ months }: { months: ReadonlyArray<MonthCount> }) {
  return (
    <figure>
      <ChartContainer config={config} className="aspect-auto h-44 w-full" aria-hidden="true">
        <BarChart data={[...months]} margin={{ top: 22, right: 0, bottom: 0, left: 0 }} barCategoryGap="18%">
          <XAxis
            dataKey="key"
            tickLine={false}
            axisLine={false}
            interval={0}
            tickMargin={6}
            tick={{ fontSize: 14, fontWeight: 700, fill: "var(--muted-foreground)" }}
            tickFormatter={(key: string) => months.find((month) => month.key === key)?.short ?? ""}
          />
          <Bar
            dataKey="count"
            fill="var(--color-count)"
            radius={[6, 6, 0, 0]}
            minPointSize={3}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="count"
              position="top"
              formatter={(value: number) => (value > 0 ? value : "")}
              style={{ fontSize: 14, fontWeight: 800, fill: "var(--foreground)" }}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
      <figcaption className="sr-only">
        <ul>
          {months.map((month) => (
            <li key={month.key}>
              {month.label} : {month.count} session{month.count > 1 ? "s" : ""}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
