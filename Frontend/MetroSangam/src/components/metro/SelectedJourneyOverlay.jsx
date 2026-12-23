
import { useEffect, useMemo, useState } from "react";
import {
  CircleMarker,
  Polyline,
  Popup,
  useMap,
} from "react-leaflet";
import { API_BASE_URL } from "../../api/metroApi.js";

const ROUTE_URL =
  import.meta.env.VITE_METRO_ROUTE_URL ||
  `${API_BASE_URL}/metro/route`;

const COLORS = {
  "Red Line": "#EF4444",
  "Yellow Line": "#EAB308",
  "Blue Line": "#2563EB",
  "Green Line": "#22C55E",
  "Violet Line": "#8B5CF6",
  "Pink Line": "#EC4899",
  "Magenta Line": "#D946EF",
  "Grey Line": "#9CA3AF",
  "Airport Express": "#F97316",
  "Aqua Line": "#06B6D4",
  "Rapid Metro Gurgaon": "#14B8A6",
};

function getColor(line) {
  return COLORS[line] || "#FFFFFF";
}

// Automatically zoom to the selected journey.
function FitSelectedRoute({ points }) {
  const map = useMap();

  useEffect(() => {
    if (points.length < 2) return;

    map.fitBounds(points, {
      padding: [45, 45],
      maxZoom: 13,
    });
  }, [map, points]);

  return null;
}

export default function SelectedJourneyOverlay({
  sourceStation = "",
  destinationStation = "",
  coordinates,
  supportedStations,
}) {
  const [response, setResponse] = useState(null);

  const source = sourceStation.trim();
  const destination = destinationStation.trim();

  const key = JSON.stringify([source, destination]);

  const valid =
    source !== destination &&
    supportedStations.has(source) &&
    supportedStations.has(destination);

  // Fetch a route when both selected stations are valid.
  useEffect(() => {
    if (!valid) return undefined;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const url = new URL(ROUTE_URL);

        url.searchParams.set("source", source);
        url.searchParams.set("destination", destination);

        const result = await fetch(url, {
          signal: controller.signal,
        });

        const payload = await result.json();

        if (
          !result.ok ||
          !payload.success ||
          !payload.route
        ) {
          throw new Error(
            payload.message || "Unable to calculate route"
          );
        }

        if (!controller.signal.aborted) {
          setResponse({
            key,
            route: payload.route,
            error: "",
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({
            key,
            route: null,
            error: error.message,
          });
        }
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [valid, source, destination, key]);

  // Never display an old result after the user
  // changes the source or destination.
  const current =
    valid && response?.key === key
      ? response
      : null;

  const route = current?.route ?? null;

  const visual = useMemo(() => {
    if (!route) {
      return {
        segments: [],
        points: [],
        interchangeStations: [],
        missing: [],
        hasLineData: false,
      };
    }

    const stations = route.routeStations ?? [];
    const lines = route.segmentLines ?? [];

    const hasLineData =
      Array.isArray(lines) &&
      lines.length === stations.length - 1;

    const segments = [];
    const points = [];
    const missing = new Set();
    const interchangeStations = [];

    for (const station of stations) {
      const point = coordinates.get(station);

      if (point) {
        points.push(point);
      } else {
        missing.add(station);
      }
    }

    for (let i = 0; i < stations.length - 1; i++) {
      const from = coordinates.get(stations[i]);
      const to = coordinates.get(stations[i + 1]);

      // Do not draw fictitious edges through
      // stations with missing coordinates.
      if (!from || !to) continue;

      const line = hasLineData
        ? lines[i]
        : "Unknown";

      segments.push({
        key: `selected-${i}`,
        from,
        to,
        line,
        color: getColor(line),
      });
    }

    if (hasLineData) {
      for (let i = 1; i < stations.length - 1; i++) {
        if (lines[i - 1] === lines[i]) continue;

        const position = coordinates.get(stations[i]);

        if (!position) continue;

        interchangeStations.push({
          name: stations[i],
          position,
          fromLine: lines[i - 1],
          toLine: lines[i],
        });
      }
    }

    return {
      segments,
      points,
      interchangeStations,
      missing: [...missing],
      hasLineData,
    };
  }, [route, coordinates]);

  if (!valid) return null;

  return (
    <>
      {route && (
        <>
          <FitSelectedRoute points={visual.points} />

          {/* Selected journey connections */}
          {visual.segments.map((segment) => (
            <Polyline
              key={segment.key}
              positions={[segment.from, segment.to]}
              pathOptions={{
                color: segment.color,
                weight: 9,
                opacity: 1,
              }}
            >
              <Popup>
                <strong>{segment.line}</strong>
              </Popup>
            </Polyline>
          ))}

          {/* Interchange markers */}
          {visual.interchangeStations.map((station) => (
            <CircleMarker
              key={`change-${station.name}`}
              center={station.position}
              radius={10}
              pathOptions={{
                color: "#FFFFFF",
                weight: 3,
                fillColor: "#F59E0B",
                fillOpacity: 1,
              }}
            >
              <Popup>
                <strong>Interchange: {station.name}</strong>
                <p>
                  {station.fromLine} → {station.toLine}
                </p>
              </Popup>
            </CircleMarker>
          ))}

          {/* Source station */}
          {coordinates.has(route.sourceStation) && (
            <CircleMarker
              center={coordinates.get(route.sourceStation)}
              radius={12}
              pathOptions={{
                color: "#FFFFFF",
                weight: 3,
                fillColor: "#10B981",
                fillOpacity: 1,
              }}
            >
              <Popup>
                <strong>Start: {route.sourceStation}</strong>
              </Popup>
            </CircleMarker>
          )}

          {/* Destination station */}
          {coordinates.has(route.destinationStation) && (
            <CircleMarker
              center={coordinates.get(route.destinationStation)}
              radius={12}
              pathOptions={{
                color: "#FFFFFF",
                weight: 3,
                fillColor: "#EF4444",
                fillOpacity: 1,
              }}
            >
              <Popup>
                <strong>
                  Destination: {route.destinationStation}
                </strong>
              </Popup>
            </CircleMarker>
          )}

          {/* Route information overlay */}
          <div className="pointer-events-none absolute bottom-8 left-3 z-[1000] max-w-[85%] rounded-lg border border-white/20 bg-slate-950/95 px-3 py-2 text-xs text-white shadow-xl">
            <strong>{route.stops} stops</strong>
            {" · "}
            {route.interchanges} interchanges

            {visual.missing.length > 0 && (
              <p className="mt-1 text-amber-300">
                {visual.missing.length} route stations
                have no mapped coordinates.
              </p>
            )}

            {!visual.hasLineData && (
              <p className="mt-1 text-amber-300">
                Segment line information unavailable.
              </p>
            )}
          </div>
        </>
      )}

      {current?.error && (
        <div className="pointer-events-none absolute bottom-8 left-3 z-[1000] max-w-[85%] rounded-lg bg-red-950 px-3 py-2 text-xs text-white">
          {current.error}
        </div>
      )}
    </>
  );
}
