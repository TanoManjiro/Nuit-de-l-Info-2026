import { LEVELS, type Level } from "@/lib/levels";
import { cn } from "@/lib/utils";

/** Boutons segmentés 0 / 1-5 / 6-20 / 20+. */
export function LevelPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Level;
  onChange: (value: Level) => void;
}) {
  return (
    <div>
      <p className="text-lg font-bold">{label}</p>
      <div
        role="radiogroup"
        aria-label={label}
        className="mt-1.5 grid grid-cols-4 overflow-hidden rounded-2xl border-2 border-input bg-card"
      >
        {LEVELS.map((level) => {
          const selected = level === value;
          return (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(level)}
              className={cn(
                "h-14 cursor-pointer border-l-2 border-input text-lg font-extrabold tabular-nums transition-colors first:border-l-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden focus-visible:ring-inset",
                selected ? "bg-primary text-primary-foreground" : "text-foreground",
              )}
            >
              {level}
            </button>
          );
        })}
      </div>
    </div>
  );
}
