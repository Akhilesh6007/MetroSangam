
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/metroApi.js";

const ROUTE_API_URL =
  import.meta.env.VITE_METRO_ROUTE_URL ||
  `${API_BASE_URL}/metro/route`;

const DMRC_WEBSITE =
  "https://delhimetrorail.com/";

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

export default function MetroTrainTimings({
  sourceStation = "",
  destinationStation = "",
}) {
  const [response, setResponse] = useState(null);
  const [copyMessage, setCopyMessage] = useState("");

  const source = sourceStation.trim();
  const destination = destinationStation.trim();

  const ready =
    source.length > 0 &&
    destination.length > 0 &&
    source.toLowerCase() !==
      destination.toLowerCase();

  const requestKey = JSON.stringify([
    source,
    destination,
  ]);

  useEffect(() => {
    if (!ready) return undefined;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const url = new URL(ROUTE_API_URL);

        url.searchParams.set("source", source);
        url.searchParams.set(
          "destination",
          destination
        );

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
            payload.message ||
              "Unable to load route information."
          );
        }

        if (!controller.signal.aborted) {
          setResponse({
            key: requestKey,
            route: payload.route,
            error: "",
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({
            key: requestKey,
            route: null,
            error: error.message,
          });
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [ready, source, destination, requestKey]);

  // Hide previous journey data immediately
  // when the selected stations change.
  const current =
    ready && response?.key === requestKey
      ? response
      : null;

  const route = current?.route;
  const loading = ready && current === null;

  const firstLine =
    route?.segmentLines?.[0] ||
    route?.metroLines?.[0] ||
    null;

  const nextStation =
    route?.routeStations?.[1] || null;

  async function copyJourney() {
    if (!ready) return;

    try {
      await navigator.clipboard.writeText(
        `Source: ${source}\nDestination: ${destination}`
      );

      setCopyMessage(
        "Journey station names copied."
      );
    } catch {
      setCopyMessage(
        "Unable to copy. Enter the station names manually."
      );
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">

      {/* Header */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-400">
          Passenger Essentials
        </p>

        <h3 className="mt-2 text-xl font-bold text-white">
          First & Last Metro Train
        </h3>

        <p className="mt-2 text-sm text-slate-400">
          Check your boarding direction and
          find the official first and last
          train timings for your journey.
        </p>
      </div>

      {/* Selected Stations */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">

        <div className="rounded-xl bg-slate-950 p-4">
          <p className="text-xs text-slate-400">
            Boarding Station
          </p>

          <p className="mt-2 font-semibold text-white">
            {source || "Not selected"}
          </p>
        </div>

        <div className="rounded-xl bg-slate-950 p-4">
          <p className="text-xs text-slate-400">
            Destination Station
          </p>

          <p className="mt-2 font-semibold text-white">
            {destination || "Not selected"}
          </p>
        </div>

      </div>

      {!ready && (
        <p className="mt-4 text-sm text-amber-300">
          Select two different stations in
          Create a Metro Trip.
        </p>
      )}

      {loading && (
        <p
          role="status"
          className="mt-4 text-sm text-slate-300"
        >
          Loading your journey information...
        </p>
      )}

      {current?.error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-500/10 p-4 text-sm text-red-300"
        >
          {current.error}
        </p>
      )}

      {route && (
        <div className="mt-5 space-y-4">

          {/* Boarding Line */}
          <div className="rounded-xl border border-white/10 bg-slate-950 p-4">

            <h4 className="text-sm font-bold text-white">
              Your Boarding Information
            </h4>

            {firstLine && (
              <div className="mt-3 flex items-center gap-3">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    backgroundColor:
                      LINE_COLORS[firstLine] ||
                      "#94A3B8",
                  }}
                />

                <span className="font-semibold text-white">
                  {firstLine}
                </span>
              </div>
            )}

            {nextStation && (
              <p className="mt-3 text-sm text-slate-300">
                The next station on your
                calculated journey is{" "}
                <strong className="text-white">
                  {nextStation}
                </strong>.
              </p>
            )}

            <p className="mt-3 text-xs text-slate-400">
              Confirm the train's terminal
              direction and platform at the
              station before boarding.
            </p>
          </div>

          {/* Route Summary */}
          <div className="grid grid-cols-2 gap-3">

            <div className="rounded-xl bg-slate-950 p-4 text-center">
              <p className="text-2xl font-bold text-white">
                {route.stops}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Route Stops
              </p>
            </div>

            <div className="rounded-xl bg-slate-950 p-4 text-center">
              <p className="text-2xl font-bold text-white">
                {route.interchanges}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Interchanges
              </p>
            </div>

          </div>
        </div>
      )}

      {/* First and Last Train Status */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">

        <div className="rounded-xl border border-white/10 bg-slate-950 p-4">
          <p className="text-sm font-semibold text-emerald-300">
            First Train
          </p>

          <p className="mt-2 text-lg font-bold text-white">
            Check Official Timetable
          </p>

          <p className="mt-2 text-xs text-slate-400">
            No verified station-and-direction
            departure time is loaded yet.
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-950 p-4">
          <p className="text-sm font-semibold text-red-300">
            Last Train
          </p>

          <p className="mt-2 text-lg font-bold text-white">
            Check Official Timetable
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Check the final train that serves
            your particular destination.
          </p>
        </div>

      </div>

      {/* Official Timings */}
      <div className="mt-5 flex flex-wrap gap-3">

        <a
          href={DMRC_WEBSITE}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500"
        >
          Check Official Train Timings
        </a>

        <button
          type="button"
          onClick={copyJourney}
          disabled={!ready}
          className="rounded-xl border border-white/20 bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-40"
        >
          Copy Journey
        </button>

      </div>

      {copyMessage && (
        <p
          role="status"
          className="mt-3 text-xs text-slate-300"
        >
          {copyMessage}
        </p>
      )}

      {/* Important Notice */}
      <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

        <p className="text-sm font-bold text-amber-300">
          Train Timing Notice
        </p>

        <p className="mt-2 text-sm leading-6 text-slate-300">
          Open the official DMRC website and
          select its First/Last Train Time
          checker. Enter your station and
          required travel direction.
          Weekends, holidays, maintenance
          and special events may change
          the timetable.
        </p>

        <p className="mt-2 text-xs text-amber-300">
          MetroSangam does not yet provide
          verified first or last departure
          times or live train arrivals.
        </p>
      </div>

    </section>
  );
}
