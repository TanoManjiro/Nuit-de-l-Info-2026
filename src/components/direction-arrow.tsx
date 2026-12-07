import { ArrowUp } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Flèche qui montre vers où vont la houle ou le vent. Open-Meteo donne la direction
 * d'où ils viennent : on tourne donc de 180°.
 */
export function DirectionArrow({
  degrees,
  className,
}: {
  degrees: number | null;
  className?: string;
}) {
  if (degrees === null) return null;
  return (
    <ArrowUp
      aria-hidden="true"
      strokeWidth={2.75}
      className={cn("size-5 shrink-0", className)}
      style={{ transform: `rotate(${(degrees + 180) % 360}deg)` }}
    />
  );
}
