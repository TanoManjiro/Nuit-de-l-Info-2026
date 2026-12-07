import { Check } from "lucide-react";

import type { Choice } from "@/lib/report";
import { cn } from "@/lib/utils";

/** Grille de grosses puces à cocher (plusieurs réponses possibles). */
export function ChoiceChips({
  label,
  choices,
  selected,
  onToggle,
}: {
  label: string;
  choices: ReadonlyArray<Choice>;
  selected: ReadonlyArray<string>;
  onToggle: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-3">
      {choices.map((choice) => {
        const checked = selected.includes(choice.value);
        return (
          <button
            key={choice.value}
            type="button"
            aria-pressed={checked}
            onClick={() => onToggle(choice.value)}
            className={cn(
              "flex min-h-16 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-2 px-2 py-2 text-center text-base leading-tight font-bold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden",
              checked
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card text-foreground",
            )}
          >
            {checked ? <Check className="size-5 shrink-0" strokeWidth={3} aria-hidden="true" /> : null}
            <span>{choice.label}</span>
          </button>
        );
      })}
    </div>
  );
}
