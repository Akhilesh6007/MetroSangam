
import { useEffect, useState } from "react";

import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Polyline,
  Popup,
} from "react-leaflet";


import StationDetailsPanel from "./StationDetailsPanel.jsx";



import SelectedJourneyOverlay from "./SelectedJourneyOverlay.jsx";


import "leaflet/dist/leaflet.css";
import { API_BASE_URL } from "../../api/metroApi.js";

// ==========================================
// MetroSangam - Interactive Delhi Metro Map
// ==========================================

// Existing MetroSangam backend endpoint
const NETWORK_API_URL =
  import.meta.env.VITE_METRO_NETWORK_URL ||
  `${API_BASE_URL}/metro/network`;

// Geographic coordinates copied to public/data
const STATION_GEOJSON_URL =
  "/data/metroStationCoordinates.candidate.geojson";

// Delhi Metro line colors
const LINE_COLORS = {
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

// Normalize metro branch names
function getCanonicalLineName(name) {
  if (name === "Blue Line Branch") {
    return "Blue Line";
  }

  if (name === "Green Line Branch") {
    return "Green Line";
  }

  if (name === "Magenta Line North Segment") {
    return "Magenta Line";
  }

  return name;
}

// Find the correct metro color
function getLineColor(lineName) {
  const name = getCanonicalLineName(lineName);

  return LINE_COLORS[name] || "#94A3B8";
}

// Validate geographic coordinates
function isValidCoordinate(coordinates) {
  if (
    !Array.isArray(coordinates) ||
    coordinates.length < 2
  ) {
    return false;
  }

  const [longitude, latitude] = coordinates;

  return (
    Number.isFinite(longitude) &&
    Number.isFinite(latitude) &&
    longitude >= 76 &&
    longitude <= 79 &&
    latitude >= 27 &&
    latitude <= 30
  );
}

// ==========================================
// Main map component
// ==========================================


export default function MetroNetworkMap({
  sourceStation = "",
  destinationStation = "",
}) {


    const [selectedStation, setSelectedStation] = useState(null);


  const [mapData, setMapData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  // ========================================
  // Load metro routes and station coordinates
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    async function loadNetwork() {
      try {
        const [networkResponse, geoResponse] =
          await Promise.all([
            fetch(NETWORK_API_URL, {
              signal: controller.signal,
            }),

            fetch(STATION_GEOJSON_URL, {
              signal: controller.signal,
            }),
          ]);

        if (!networkResponse.ok) {
          throw new Error(
            `Metro API error: HTTP ${networkResponse.status}`
          );
        }

        if (!geoResponse.ok) {
          throw new Error(
            "Metro station coordinate file not found."
          );
        }

        const [network, geojson] =
          await Promise.all([
            networkResponse.json(),
            geoResponse.json(),
          ]);

        // Validate API response
        if (
          !network.success ||
          !Array.isArray(network.routes)
        ) {
          throw new Error(
            "Invalid metro network API response."
          );
        }

        // Validate GeoJSON
        if (
          geojson.type !== "FeatureCollection" ||
          !Array.isArray(geojson.features)
        ) {
          throw new Error(
            "Invalid station coordinate GeoJSON."
          );
        }

        if (!controller.signal.aborted) {
          setMapData({
            network,
            geojson,
          });

          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.message ||
              "Unable to load metro map."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadNetwork();

    return () => {
      controller.abort();
    };
  }, []);

  // ========================================
  // Loading state
  // ========================================

  if (loading) {
    return (
      <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
        <p
          role="status"
          className="text-sm text-slate-300"
        >
          Loading Delhi Metro Network Map...
        </p>
      </section>
    );
  }

  // ========================================
  // Error state
  // ========================================

  if (error || !mapData) {
    return (
      <section className="rounded-2xl border border-red-500/30 bg-slate-900 p-6">
        <h3 className="text-lg font-bold text-red-400">
          Metro Map Unavailable
        </h3>

        <p
          role="alert"
          className="mt-2 text-sm text-slate-300"
        >
          {error || "Metro map data is unavailable."}
        </p>

        <p className="mt-3 text-xs text-slate-400">
          Check the backend network API and the
          station coordinate GeoJSON file.
        </p>
      </section>
    );
  }

  const { network, geojson } = mapData;

  // ========================================
  // Build station coordinate lookup
  // ========================================

  const coordinates = new Map();

  for (const feature of geojson.features) {
    const name = feature?.properties?.name;

    const geometry = feature?.geometry;

    if (
      typeof name !== "string" ||
      geometry?.type !== "Point" ||
      !isValidCoordinate(geometry.coordinates)
    ) {
      continue;
    }

    const [longitude, latitude] =
      geometry.coordinates;

    // Leaflet uses latitude, longitude order
    coordinates.set(name, [
      latitude,
      longitude,
    ]);
  }

  // ========================================
  // Build metro route connections
  // ========================================

  const connections = [];

  const stationLines = new Map();

  const networkStations = new Set();

  for (const route of network.routes) {
    if (!Array.isArray(route.stations)) {
      continue;
    }

    const lineName =
      getCanonicalLineName(route.name);

    const color = getLineColor(route.name);

    // Record the metro lines for each station
    for (const station of route.stations) {
      networkStations.add(station);

      if (!stationLines.has(station)) {
        stationLines.set(
          station,
          new Set()
        );
      }

      stationLines.get(station).add(
        lineName
      );
    }

    // Connect consecutive stations
    for (
      let i = 0;
      i < route.stations.length - 1;
      i++
    ) {
      const fromName =
        route.stations[i];

      const toName =
        route.stations[i + 1];

      const from =
        coordinates.get(fromName);

      const to =
        coordinates.get(toName);

      // Do not invent missing station positions
      if (!from || !to) {
        continue;
      }

      connections.push({
        id: `${route.name}-${i}`,
        fromName,
        toName,
        positions: [from, to],
        color,
        lineName,
      });
    }
  }

  // ========================================
  // Identify missing coordinates
  // ========================================

  const missingStations = [
    ...networkStations,
  ].filter(
    (station) =>
      !coordinates.has(station)
  );

  // Only display stations in the actual network
  const mappedStations = [
    ...networkStations,
  ].filter(
    (station) =>
      coordinates.has(station)
  );

  // ========================================
  // Render interactive map
  // ========================================

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900 p-5 sm:p-6">

      {/* Header */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <h3 className="text-xl font-bold text-white">
            Delhi Metro Interactive Map
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Explore metro stations, lines,
            connections, and interchanges.
          </p>
        </div>

        <span className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300">
          MetroSangam Network
        </span>

      </div>

      {/* Network statistics */}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">

        <div className="rounded-xl bg-slate-950 p-4 text-center">
          <p className="text-2xl font-bold text-white">
            {mappedStations.length}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Mapped Stations
          </p>
        </div>

        <div className="rounded-xl bg-slate-950 p-4 text-center">
          <p className="text-2xl font-bold text-white">
            {network.routes.length}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Route Segments
          </p>
        </div>

        <div className="col-span-2 rounded-xl bg-slate-950 p-4 text-center sm:col-span-1">
          <p className="text-2xl font-bold text-white">
            {missingStations.length}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Unmapped Stations
          </p>
        </div>

      </div>

      {/* Metro line legend */}

      <div className="mt-5">

        <h4 className="mb-3 text-sm font-bold text-slate-300">
          Metro Line Legend
        </h4>

        <div className="flex flex-wrap gap-2">

          {Object.entries(LINE_COLORS).map(
            ([name, color]) => (
              <span
                key={name}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950 px-3 py-2 text-xs text-slate-200"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: color,
                  }}
                />

                {name}
              </span>
            )
          )}

        </div>
      </div>

      {/* Leaflet Map */}

      <div className="mt-5 overflow-hidden rounded-2xl border border-white/10">

        <MapContainer
          center={[28.65, 77.2]}
          zoom={10}
          minZoom={8}
          maxZoom={17}
          scrollWheelZoom={false}
          style={{
            height: "560px",
            width: "100%",
          }}
        >

          {/* OpenStreetMap base tiles */}

          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Colored metro connections */}

          {connections.map(
            (connection) => (
              <Polyline
                key={connection.id}
                positions={
                  connection.positions
                }
                pathOptions={{
                  color:
                    connection.color,
                  weight: 4,
                  opacity: 0.85,
                }}
              >
                <Popup>
                  <div>
                    <strong>
                      {connection.lineName}
                    </strong>

                    <p>
                      {connection.fromName}
                      {" → "}
                      {connection.toName}
                    </p>
                  </div>
                </Popup>
              </Polyline>
            )
          )}

          {/* Station markers */}

          {mappedStations.map(
            (name) => {
              const position =
                coordinates.get(name);

              const lines = [
                ...(
                  stationLines.get(name) ||
                  []
                ),
              ].sort();

              const isInterchange =
                lines.length > 1;

              const stationColor =
                isInterchange
                  ? "#F59E0B"
                  : getLineColor(
                      lines[0]
                    );

              return (
                <CircleMarker
                  key={name}
                  center={position}
                  eventHandlers={{
                    click: () => setSelectedStation(name),
                  }}
                  radius={
                    isInterchange
                      ? 7
                      : 4
                  }
                  pathOptions={{
                    color: "#FFFFFF",
                    weight:
                      isInterchange
                        ? 2
                        : 1,
                    fillColor:
                      stationColor,
                    fillOpacity: 0.95,
                  }}
                >
                  <Popup>

                    <div className="min-w-40">

                      <strong>
                        {name}
                      </strong>

                      {isInterchange && (
                        <p>
                          Interchange Station
                        </p>
                      )}

                      <p>
                        {lines.join(", ")}
                      </p>

                    </div>

                  </Popup>
                </CircleMarker>
              );
            }
          )}


            {/* Highlight the selected passenger journey */}
            <SelectedJourneyOverlay
            sourceStation={sourceStation}
            destinationStation={destinationStation}
            coordinates={coordinates}
            supportedStations={networkStations}
            />


        </MapContainer>

      </div>

      {/* Selected Station Information */}
      {selectedStation && (
        <StationDetailsPanel
          name={selectedStation}
          lines={[
            ...(stationLines.get(selectedStation) || []),
          ]}
          position={coordinates.get(selectedStation) || null}
          onClose={() => setSelectedStation(null)}
        />
      )}

      {/* Map information */}

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">

        <span>
          ● Colored markers: Metro Stations
        </span>

        <span>
          ● Orange markers: Interchanges
        </span>

        <span>
          ● Colored lines: Metro Connections
        </span>

      </div>

      {/* Dataset warning */}

      <p className="mt-4 text-xs leading-5 text-amber-300">
        Development network preview. Station
        coordinates are sourced from a candidate
        OpenStreetMap dataset and require
        verification. Lines are drawn between
        station coordinates and do not represent
        exact railway track geometry.
      </p>

      {/* Missing stations */}

      {missingStations.length > 0 && (
        <details className="mt-4 rounded-xl border border-white/10 p-4">

          <summary className="cursor-pointer text-sm font-semibold text-white">
            View Unmapped Stations (
            {missingStations.length})
          </summary>

          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-300">

            {missingStations.map(
              (station) => (
                <li key={station}>
                  {station}
                </li>
              )
            )}

          </ul>

        </details>
      )}

    </section>
  );
}
