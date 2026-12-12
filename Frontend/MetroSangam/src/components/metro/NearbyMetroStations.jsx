
import { useEffect, useMemo, useState } from "react";

// ==========================================
// MetroSangam — Nearby Metro Stations
// Phase 13.6
// ==========================================

const GEOJSON_URL =
  "/data/metroStationCoordinates.candidate.geojson";

const MAX_RESULTS = 5;

// Convert degrees to radians
function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

// Calculate straight-line geographical distance
function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const earthRadiusKm = 6371;

  const latitudeDifference = toRadians(lat2 - lat1);
  const longitudeDifference = toRadians(lon2 - lon1);

  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(longitudeDifference / 2) ** 2;

  const c = 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );

  return earthRadiusKm * c;
}

function formatDistance(km) {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }

  return `${km.toFixed(2)} km`;
}

// Open Google Maps walking directions.
// The user's precise location is NOT included
// in the generated URL.
function getWalkingDirectionsUrl(station) {
  const params = new URLSearchParams({
    api: "1",
    destination:
      `${station.latitude},${station.longitude}`,
    travelmode: "walking",
  });

  return (
    `https://www.google.com/maps/dir/?${params.toString()}`
  );
}

export default function NearbyMetroStations({
  onChooseSource,
}) {
  const [stations, setStations] = useState(null);
  const [loadError, setLoadError] = useState("");

  const [position, setPosition] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");

  const [selectedSource, setSelectedSource] =
    useState("");

  // ========================================
  // Load station coordinates
  // ========================================
  useEffect(() => {
    const controller = new AbortController();

    async function loadStations() {
      try {
        const response = await fetch(GEOJSON_URL, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(
            "Station coordinate file could not be loaded."
          );
        }

        const geojson = await response.json();

        if (
          geojson.type !== "FeatureCollection" ||
          !Array.isArray(geojson.features)
        ) {
          throw new Error(
            "Invalid metro station coordinate data."
          );
        }

        const uniqueStations = new Map();

        for (const feature of geojson.features) {
          const name = feature?.properties?.name;
          const coordinates =
            feature?.geometry?.coordinates;

          if (
            typeof name !== "string" ||
            !name.trim() ||
            feature?.geometry?.type !== "Point" ||
            !Array.isArray(coordinates) ||
            coordinates.length < 2
          ) {
            continue;
          }

          const [longitude, latitude] = coordinates;

          if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < 27 ||
            latitude > 30 ||
            longitude < 76 ||
            longitude > 79
          ) {
            continue;
          }

          if (!uniqueStations.has(name)) {
            uniqueStations.set(name, {
              name,
              latitude,
              longitude,
            });
          }
        }

        const result = [...uniqueStations.values()];

        if (result.length === 0) {
          throw new Error(
            "No valid station coordinates were found."
          );
        }

        if (!controller.signal.aborted) {
          setStations(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(
            error.message ||
              "Unable to load station coordinates."
          );
        }
      }
    }

    loadStations();

    return () => controller.abort();
  }, []);

  // ========================================
  // Request location when user clicks
  // ========================================
  function findNearbyStations() {
    if (locating) return;

    setLocationError("");
    setSelectedSource("");

    if (!window.isSecureContext) {
      setLocationError(
        "Location requires HTTPS or localhost."
      );
      return;
    }

    if (!navigator.geolocation) {
      setLocationError(
        "Your browser does not support location services."
      );
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      (result) => {
        setPosition({
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          accuracy: result.coords.accuracy,
        });

        setLocating(false);
        setLocationError("");
      },

      (error) => {
        setLocating(false);

        if (error.code === 1) {
          setLocationError(
            "Location permission denied. Enable location permission in your browser and try again."
          );
        } else if (error.code === 2) {
          setLocationError(
            "Your device location is unavailable. Check your location settings."
          );
        } else if (error.code === 3) {
          setLocationError(
            "Location request timed out. Please try again."
          );
        } else {
          setLocationError(
            "Unable to determine your location."
          );
        }
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000,
      }
    );
  }

  // ========================================
  // Calculate nearby stations
  // ========================================
  const nearbyStations = useMemo(() => {
    if (!position || !Array.isArray(stations)) {
      return [];
    }

    return stations
      .map((station) => ({
        ...station,

        distanceKm: calculateDistanceKm(
          position.latitude,
          position.longitude,
          station.latitude,
          station.longitude
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, MAX_RESULTS);
  }, [position, stations]);

  function chooseStationAsSource(stationName) {
    if (typeof onChooseSource === "function") {
      onChooseSource(stationName);
      setSelectedSource(stationName);
    }
  }

  function clearLocation() {
    setPosition(null);
    setLocationError("");
    setSelectedSource("");
  }

  // ========================================
  // Render
  // ========================================
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">

      {/* Header */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-400">
          Passenger Essentials
        </p>

        <h3 className="mt-2 text-xl font-bold text-white">
          Nearby Metro Stations
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Find metro stations near your current
          location and open walking directions
          to the station you choose.
        </p>
      </div>

      {/* Location controls */}
      <div className="mt-5 flex flex-wrap gap-3">

        <button
          type="button"
          onClick={findNearbyStations}
          disabled={locating || !stations}
          className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {locating
            ? "Finding your location..."
            : "Find Stations Near Me"}
        </button>

        {position && (
          <button
            type="button"
            onClick={clearLocation}
            className="rounded-xl border border-white/20 bg-slate-800 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700"
          >
            Clear Location
          </button>
        )}
      </div>

      {/* Data loading */}
      {!stations && !loadError && (
        <p
          role="status"
          className="mt-4 text-sm text-slate-400"
        >
          Loading metro station locations...
        </p>
      )}

      {/* Data error */}
      {loadError && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-500/10 p-4 text-sm text-red-300"
        >
          {loadError}
        </p>
      )}

      {/* Location error */}
      {locationError && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-amber-500/10 p-4 text-sm text-amber-300"
        >
          {locationError}
        </p>
      )}

      {/* Location ready */}
      {position && (
        <div className="mt-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <p className="text-sm font-bold text-emerald-300">
            Device Location Received
          </p>

          <p className="mt-2 text-sm text-slate-300">
            Showing the nearest mapped metro
            stations based on your device location.
          </p>

          {Number.isFinite(position.accuracy) && (
            <p className="mt-2 text-xs text-slate-400">
              Reported location accuracy:
              approximately ±
              {Math.round(position.accuracy)} metres.
            </p>
          )}

          {position.accuracy > 1500 && (
            <p className="mt-2 text-xs text-amber-300">
              Your device location is approximate.
              Nearby station rankings may be inaccurate.
            </p>
          )}
        </div>
      )}

      {/* Nearby station results */}
      {position && stations && (
        <div className="mt-6">

          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold text-white">
              Nearest Metro Stations
            </h4>

            <span className="text-xs text-slate-400">
              {nearbyStations.length} results
            </span>
          </div>

          <div className="mt-4 space-y-3">

            {nearbyStations.map((station, index) => (
              <article
                key={station.name}
                className="rounded-xl border border-white/10 bg-slate-950 p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-sm font-bold text-white">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <h5 className="font-bold text-white">
                      {station.name}
                    </h5>

                    <p className="mt-1 text-sm text-slate-400">
                      {formatDistance(station.distanceKm)}
                      {" "}away in a straight line
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex flex-wrap gap-2">

                  <a
                    href={getWalkingDirectionsUrl(station)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
                  >
                    Walking Directions
                  </a>

                  {typeof onChooseSource === "function" && (
                    <button
                      type="button"
                      onClick={() =>
                        chooseStationAsSource(station.name)
                      }
                      className="rounded-lg border border-white/20 bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                    >
                      Use as Source
                    </button>
                  )}
                </div>

              </article>
            ))}
          </div>

          {selectedSource && (
            <p
              role="status"
              className="mt-4 text-sm text-emerald-300"
            >
              {selectedSource} selected as your
              trip's source station.
            </p>
          )}
        </div>
      )}

      {/* Reliability and privacy */}
      <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

        <h5 className="text-sm font-bold text-amber-300">
          Distance & Privacy Information
        </h5>

        <p className="mt-2 text-sm leading-6 text-slate-300">
          Distances are calculated in a straight
          line, not along walking routes. Actual
          walking distance and travel time may differ.
          Station coordinates come from MetroSangam's
          candidate OpenStreetMap dataset and require
          verification.
        </p>

        <p className="mt-3 text-xs leading-5 text-slate-400">
          Your device location is requested only
          when you click Find Stations Near Me.
          This component does not send or save your
          location to the MetroSangam backend.
          Opening walking directions uses Google
          Maps, which may request its own location
          permission.
        </p>

        <p className="mt-3 text-xs text-slate-400">
          Station location data:{" "}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            OpenStreetMap contributors
          </a>
        </p>
      </div>

    </section>
  );
}
