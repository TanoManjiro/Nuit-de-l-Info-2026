import { useEffect, useState } from "react";

export type GeoState =
  | { status: "pending" }
  | { status: "granted"; latitude: number; longitude: number }
  | { status: "denied" }
  | { status: "unavailable" };

/** Demande la position une fois à l'ouverture de l'écran. */
export function useGeolocation(): GeoState {
  const [state, setState] = useState<GeoState>({ status: "pending" });

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setState({ status: "unavailable" });
      return;
    }
    let active = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (!active) return;
        setState({
          status: "granted",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        if (!active) return;
        setState({ status: error.code === error.PERMISSION_DENIED ? "denied" : "unavailable" });
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60 * 1000 },
    );
    return () => {
      active = false;
    };
  }, []);

  return state;
}
