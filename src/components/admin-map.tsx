import "leaflet/dist/leaflet.css";

import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";

import { circleRadius, formatPercent, type PollutionLevel, type SpotStat } from "@/lib/adminStats";

// Leaflet colorie par attribut ; ces classes reprennent les couleurs du thème.
const LEVEL_CLASS: Record<PollutionLevel, string> = {
  none: "fill-pollution-none stroke-pollution-none",
  low: "fill-pollution-low stroke-pollution-low",
  mid: "fill-pollution-mid stroke-pollution-mid",
  high: "fill-pollution-high stroke-pollution-high",
};

/** Un cercle par spot : taille = nombre de sessions, couleur = taux de pollution signalée. */
export default function AdminMap({ spots }: { spots: ReadonlyArray<SpotStat> }) {
  const first = spots[0];
  if (!first) return null;
  const bounds = spots.map((spot) => [spot.latitude, spot.longitude] as [number, number]);

  return (
    <MapContainer
      bounds={bounds}
      boundsOptions={{ padding: [40, 40] }}
      scrollWheelZoom={false}
      className="isolate z-0 h-80 w-full rounded-2xl lg:h-[28rem]"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {spots.map((spot) => (
        <CircleMarker
          // La classe n'est lue qu'à la création : on recrée le cercle si la couleur change.
          key={`${spot.spotId}-${spot.level}`}
          center={[spot.latitude, spot.longitude]}
          radius={circleRadius(spot.count)}
          pathOptions={{ className: LEVEL_CLASS[spot.level], weight: 2, fillOpacity: 0.6 }}
        >
          <Popup>
            <strong>{spot.name}</strong>
            <br />
            {spot.count} session{spot.count > 1 ? "s" : ""}
            {spot.count > 0 ? ` · ${formatPercent(spot.pollutionRate)} avec pollution signalée` : ""}
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
