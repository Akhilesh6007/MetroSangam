
import { useEffect, useState } from "react";


import RouteTimeline from "./RouteTimeline.jsx";

import InterchangeGuide from "./InterchangeGuide.jsx";
import { API_BASE_URL } from "../../api/metroApi.js";




const STATIONS_URL =
  import.meta.env.VITE_METRO_STATIONS_URL ||
  `${API_BASE_URL}/metro/stations`;

const ROUTE_URL =
  import.meta.env.VITE_METRO_ROUTE_URL ||
  STATIONS_URL.replace(/\/stations(?:\?.*)?$/, "/route");

function normalize(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

export default function RoutePreview({
  sourceStation,
  destinationStation,
  stations = [],
  token,
}) {
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Only use canonical station names.
  const sourceName =
    stations.find(
      (station) =>
        normalize(station.name) ===
        normalize(sourceStation)
    )?.name || "";

  const destinationName =
    stations.find(
      (station) =>
        normalize(station.name) ===
        normalize(destinationStation)
    )?.name || "";

  useEffect(() => {
    if (
      !sourceName ||
      !destinationName ||
      sourceName === destinationName
    ) {
      return;
    }

    const controller = new AbortController();

    const resetTimer = setTimeout(() => {
      setLoading(true);
      setError("");
      setRoute(null);
    }, 0);

    // Avoid an API call for every keystroke.
    const timer = setTimeout(async () => {
      try {
        const url = new URL(ROUTE_URL);

        url.searchParams.set(
          "source",
          sourceName
        );

        url.searchParams.set(
          "destination",
          destinationName
        );

        const response = await fetch(url, {
          signal: controller.signal,
          headers: token
            ? {
                Authorization: `Bearer ${token}`,
              }
            : undefined,
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Route not found"
          );
        }

        if (!data.route) {
          throw new Error(
            "Invalid route response"
          );
        }

        if (!controller.signal.aborted) {
          setRoute(data.route);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.message || "Unable to load route"
          );
          setRoute(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(resetTimer);
      clearTimeout(timer);
      controller.abort();
    };
  }, [sourceName, destinationName, token]);

  return (
    <section className="md:col-span-2 rounded-2xl border border-white/10 bg-slate-950 p-5">

      <h4 className="text-lg font-bold text-white">
        Metro Route Preview
      </h4>

      <p className="mt-1 text-sm text-slate-400">
        Preview the stations and metro lines
        before creating your trip.
      </p>

      {!sourceName || !destinationName ? (
        <p className="mt-4 text-sm text-slate-400">
          Select valid source and destination
          stations to preview your route.
        </p>
      ) : sourceName === destinationName ? (
        <p className="mt-4 text-sm text-amber-300">
          Source and destination must be different.
        </p>
      ) : loading ? (
        <p role="status" className="mt-4 text-sm text-slate-300">
          Calculating route...
        </p>
      ) : error ? (
        <p role="alert" className="mt-4 text-sm text-red-400">
          {error}
        </p>
      ) : route ? (
        <div className="mt-5 space-y-4">

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-900 p-4">
              <p className="text-xs text-slate-400">
                Source
              </p>
              <p className="mt-1 font-semibold text-white">
                {route.sourceStation}
              </p>
            </div>

            <div className="rounded-xl bg-slate-900 p-4">
              <p className="text-xs text-slate-400">
                Destination
              </p>
              <p className="mt-1 font-semibold text-white">
                {route.destinationStation}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-900 p-4 text-center">
              <p className="text-2xl font-bold text-white">
                {route.stops}
              </p>
              <p className="text-xs text-slate-400">
                Metro Stops
              </p>
            </div>

            <div className="rounded-xl bg-slate-900 p-4 text-center">
              <p className="text-2xl font-bold text-white">
                {route.interchanges}
              </p>
              <p className="text-xs text-slate-400">
                Interchanges
              </p>
            </div>
          </div>

          <div>
            <h5 className="mb-2 text-sm font-semibold text-slate-300">
              Metro Lines
            </h5>

            <div className="flex flex-wrap gap-2">
              {route.metroLines.map((line, index) => (
                <span
                  key={`${line}-${index}`}
                  className="rounded-full border border-white/20 bg-slate-800 px-3 py-1 text-sm text-white"
                >
                  {line}
                </span>
              ))}
            </div>
          </div>

          
{/* Visual Metro Route Timeline */}

        
{/* Smart step-by-step interchange instructions */}
<InterchangeGuide route={route} />

        <RouteTimeline route={route} />


          {route.isPartialNetwork && (
            <p className="text-xs text-amber-300">
              Route calculated using MetroSangam's
              development network. Verify current
              services before travelling.
            </p>
          )}
        </div>
      ) : null}

    </section>
  );
}
