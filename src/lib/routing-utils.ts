export interface RouteStep {
  instruction: string;
  distance: number;
}

export interface RouteResult {
  coordinates: [number, number][];
  distanceMeters: number;
  distanceFormatted: string;
  durationMinutes: number;
  steps: RouteStep[];
}

export function formatRouteDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export async function fetchOSRMRoute(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number,
): Promise<RouteResult> {
  const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson&steps=true`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Gagal mengambil rute dari server OSRM.");
  }

  const data = await response.json();
  if (data.code !== "Ok" || !data.routes || data.routes.length === 0) {
    throw new Error("Rute jalan raya tidak ditemukan untuk tujuan ini.");
  }

  const route = data.routes[0];
  // Konversi koordinat GeoJSON [lng, lat] menjadi Leaflet [lat, lng]
  const coordinates: [number, number][] = route.geometry.coordinates.map(
    ([lng, lat]: [number, number]) => [lat, lng],
  );

  const steps: RouteStep[] =
    route.legs?.[0]?.steps?.map(
      (step: {
        name?: string;
        maneuver?: { type?: string; modifier?: string };
        distance: number;
      }) => ({
        instruction: step.name
          ? `Lanjut ke ${step.name}`
          : `${step.maneuver?.type || "Ikuti jalur"}`,
        distance: step.distance,
      }),
    ) || [];

  return {
    coordinates,
    distanceMeters: route.distance,
    distanceFormatted: formatRouteDistance(route.distance),
    durationMinutes: Math.max(1, Math.round(route.duration / 60)),
    steps,
  };
}
