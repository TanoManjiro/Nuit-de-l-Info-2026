import { CircleCheck, Scale, Thermometer, TriangleAlert } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import {
  midpoint,
  percentOn,
  riderWeightVerdict,
  sliderBounds,
  waterTempVerdict,
  type Product,
  type Range,
  type Verdict,
} from "@/lib/products";

/** Curseur + zone conseillée + verdict. Sert à la température et au gabarit. */
function RangeTool({
  icon,
  title,
  question,
  unit,
  range,
  margin,
  step,
  initial,
  verdictFor,
}: {
  icon: ReactNode;
  title: string;
  question: string;
  unit: string;
  range: Range;
  margin: number;
  step: number;
  initial: number;
  verdictFor: (value: number) => Verdict | null;
}) {
  const id = useId();
  const bounds = sliderBounds(range, margin);
  const [value, setValue] = useState(initial);
  const verdict = verdictFor(value);
  const left = percentOn(bounds, range.min);
  const width = percentOn(bounds, range.max) - left;
  const ok = verdict?.fit === "ok";

  return (
    <div className="rounded-3xl border-2 border-border bg-card p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          {icon}
        </span>
        <h3 className="text-xl font-extrabold">{title}</h3>
      </div>

      <div className="mt-4 flex items-baseline justify-between gap-3 text-base">
        <label htmlFor={id} className="text-muted-foreground">
          {question}
        </label>
        <output htmlFor={id} aria-live="off" className="font-display text-4xl leading-none text-primary">
          {String(value).replace(".", ",")}
          <span className="ml-1 text-2xl">{unit}</span>
        </output>
      </div>

      <div className="relative mt-3">
        {/* Zone conseillée par le fabricant */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full bg-secondary">
          <div
            className="absolute inset-y-0 rounded-full bg-accent"
            style={{ left: `${left}%`, width: `${width}%` }}
          />
        </div>
        <input
          id={id}
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={step}
          value={value}
          onChange={(event) => setValue(Number(event.target.value))}
          className="relative h-8 w-full cursor-pointer appearance-none bg-transparent accent-[var(--buoy)]"
        />
      </div>
      <div className="flex justify-between text-sm text-muted-foreground" aria-hidden="true">
        <span>
          {bounds.min} {unit}
        </span>
        <span className="font-semibold text-foreground">
          Conseillé : {range.min} à {range.max} {unit}
        </span>
        <span>
          {bounds.max} {unit}
        </span>
      </div>

      {verdict && (
        <div
          role="status"
          className={cn(
            "mt-4 flex gap-3 rounded-2xl p-4",
            ok ? "bg-pollution-low/12 text-foreground" : "bg-buoy/15 text-foreground",
          )}
        >
          {ok ? (
            <CircleCheck className="mt-0.5 size-6 shrink-0 text-pollution-low" aria-hidden="true" />
          ) : (
            <TriangleAlert className="mt-0.5 size-6 shrink-0 text-buoy" aria-hidden="true" />
          )}
          <div>
            <p className="text-lg font-extrabold">{verdict.title}</p>
            <p className="text-base leading-relaxed">{verdict.text}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function WaterTempTool({ product }: { product: Product }) {
  const range = product.waterTempC;
  if (!range) return null;
  return (
    <RangeTool
      icon={<Thermometer className="size-6" aria-hidden="true" />}
      title="Et sur ton spot ?"
      question="Température de l'eau"
      unit="°C"
      range={range}
      margin={6}
      step={1}
      initial={midpoint(range)}
      verdictFor={(value) => waterTempVerdict(product, value)}
    />
  );
}

export function RiderWeightTool({ product }: { product: Product }) {
  const range = product.riderWeightKg;
  if (!range) return null;
  return (
    <RangeTool
      icon={<Scale className="size-6" aria-hidden="true" />}
      title="Elle est faite pour toi ?"
      question="Ton poids"
      unit="kg"
      range={range}
      margin={20}
      step={1}
      initial={midpoint(range)}
      verdictFor={(value) => riderWeightVerdict(product, value)}
    />
  );
}

export function SizePicker({ product }: { product: Product }) {
  const [size, setSize] = useState<string | null>(null);
  if (product.sizes.length < 2) return null;
  return (
    <div className="rounded-3xl border-2 border-border bg-card p-5 sm:p-6">
      <h3 className="text-xl font-extrabold">Ta taille</h3>
      {product.sizeAdvice && (
        <p className="mt-2 text-base leading-relaxed text-muted-foreground">{product.sizeAdvice}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Tailles disponibles">
        {product.sizes.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={size === option}
            onClick={() => setSize(option)}
            className={cn(
              "h-12 min-w-12 cursor-pointer rounded-2xl border-2 px-3 text-lg font-bold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
              size === option
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-background hover:border-primary",
            )}
          >
            {option}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">
        {size ? `Taille ${size} choisie : confirme-la sur decathlon.fr.` : "Choisis une taille."}
      </p>
    </div>
  );
}
