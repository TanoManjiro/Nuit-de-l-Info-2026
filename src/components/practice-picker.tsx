import { PRACTICE_LABELS, PRACTICE_TYPES, type PracticeType } from "@/lib/practice";
import { cn } from "@/lib/utils";

export function PracticePicker({
  value,
  onChange,
}: {
  value: PracticeType;
  onChange: (value: PracticeType) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Type de pratique" className="grid grid-cols-2 gap-3">
      {PRACTICE_TYPES.map((type) => {
        const selected = type === value;
        return (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(type)}
            className={cn(
              "h-14 cursor-pointer rounded-2xl border-2 px-3 text-lg font-bold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
              selected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground",
            )}
          >
            {PRACTICE_LABELS[type]}
          </button>
        );
      })}
    </div>
  );
}
