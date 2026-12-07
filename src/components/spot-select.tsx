import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SpotSelect({
  id,
  spots,
  value,
  onChange,
}: {
  id: string;
  spots: ReadonlyArray<{ id: string; name: string }>;
  value: string | null;
  onChange: (spotId: string) => void;
}) {
  return (
    <Select value={value ?? ""} onValueChange={onChange}>
      <SelectTrigger
        id={id}
        className="h-14 rounded-2xl border-2 border-input bg-card px-4 text-lg font-bold"
      >
        <SelectValue placeholder="Choisir un spot" />
      </SelectTrigger>
      <SelectContent>
        {spots.map((spot) => (
          <SelectItem key={spot.id} value={spot.id} className="py-3 text-lg">
            {spot.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
