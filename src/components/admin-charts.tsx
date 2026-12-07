import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";

import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import type { AdminMonth, CodeCount } from "@/lib/adminStats";

const config = { count: { label: "Sessions", color: "var(--primary)" } } satisfies ChartConfig;
const tick = { fontSize: 13, fontWeight: 700, fill: "var(--muted-foreground)" };
const valueStyle = { fontSize: 14, fontWeight: 800, fill: "var(--foreground)" };

function Empty() {
  return <p className="py-8 text-center text-lg text-muted-foreground">Aucune donnée sur cette sélection.</p>;
}

/** Sessions par mois ; les mois hors saison estivale (octobre à mai) sont mis en évidence. */
export function MonthlyChart({ months }: { months: ReadonlyArray<AdminMonth> }) {
  if (months.length === 0) return <Empty />;
  return (
    <figure>
      <ChartContainer config={config} className="aspect-auto h-56 w-full" aria-hidden="true">
        <BarChart data={[...months]} margin={{ top: 22, right: 0, bottom: 0, left: 0 }} barCategoryGap="18%">
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={6}
            minTickGap={4}
            tick={tick}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} minPointSize={3} isAnimationActive={false}>
            {months.map((month) => (
              <Cell key={month.key} fill={month.offSeason ? "var(--buoy)" : "var(--input)"} />
            ))}
            <LabelList
              dataKey="count"
              position="top"
              formatter={(value: number) => (value > 0 ? value : "")}
              style={valueStyle}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-base font-bold" aria-hidden="true">
        <li className="flex items-center gap-2">
          <span className="size-4 rounded-sm bg-buoy" />
          Hors saison (octobre à mai)
        </li>
        <li className="flex items-center gap-2">
          <span className="size-4 rounded-sm bg-input" />
          Saison estivale (juin à septembre)
        </li>
      </ul>
      <figcaption className="sr-only">
        <ul>
          {months.map((month) => (
            <li key={month.key}>
              {month.label} : {month.count} session{month.count > 1 ? "s" : ""}
              {month.offSeason ? ", hors saison estivale" : ", saison estivale"}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

/** Barres horizontales : nombre de sessions par symptôme ou par pollution. */
export function CountChart({ rows }: { rows: ReadonlyArray<CodeCount> }) {
  if (rows.length === 0) return <Empty />;
  return (
    <figure>
      <ChartContainer
        config={config}
        className="aspect-auto w-full"
        style={{ height: rows.length * 44 + 8 }}
        aria-hidden="true"
      >
        <BarChart data={[...rows]} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="label"
            width={150}
            tickLine={false}
            axisLine={false}
            tick={{ ...tick, fill: "var(--foreground)" }}
          />
          <Bar dataKey="count" fill="var(--color-count)" radius={[0, 6, 6, 0]} barSize={24} isAnimationActive={false}>
            <LabelList dataKey="count" position="right" style={valueStyle} />
          </Bar>
        </BarChart>
      </ChartContainer>
      <figcaption className="sr-only">
        <ul>
          {rows.map((row) => (
            <li key={row.code}>
              {row.label} : {row.count} session{row.count > 1 ? "s" : ""}
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}
