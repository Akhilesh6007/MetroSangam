
import { useState } from "react";

/**
 * MetroSangam — Last-Mile Connectivity
 *
 * Phase 13.6B
 *
 * Opens external transport searches and directions.
 * Does not use a paid API or collect live location.
 */

const TRANSPORT_OPTIONS = [
  {
    id: "bus",
    title: "Nearby Bus Stops",
    description: "Find bus stops around this metro station.",
    search: "bus stops",
    icon: "🚌",
  },
  {
    id: "auto",
    title: "Auto-Rickshaw Stands",
    description: "Search for nearby auto-rickshaw stands.",
    search: "auto rickshaw stands",
    icon: "🛺",
  },
  {
    id: "erickshaw",
    title: "E-Rickshaw Stands",
    description: "Find local e-rickshaw pickup points.",
    search: "e rickshaw stands",
    icon: "📍",
  },
  {
    id: "cycle",
    title: "Cycle Parking",
    description: "Explore nearby cycle parking options.",
    search: "bicycle parking",
    icon: "🚲",
  },
];

const ONE_DELHI_URL =
  "https://play.google.com/store/apps/details?id=com.delhitransport.onedelhi";

// Google Maps search URL
function createSearchUrl(type, stationName) {
  const query =
    `${type} near ${stationName} Metro Station, Delhi NCR, India`;

  const params = new URLSearchParams({
    api: "1",
    query,
  });

  return (
    `https://www.google.com/maps/search/?${params.toString()}`
  );
}

// Google Maps directions URL
function createDirectionsUrl(
  stationName,
  destination,
  travelMode
) {
  const params = new URLSearchParams({
    api: "1",
    origin:
      `${stationName} Metro Station, Delhi NCR, India`,
    destination,
    travelmode: travelMode,
  });

  return (
    `https://www.google.com/maps/dir/?${params.toString()}`
  );
}

export default function LastMileConnections({
  stationName = "",
}) {
  const [destination, setDestination] =
    useState("");

  const station = stationName.trim();
  const finalDestination = destination.trim();

  if (!station) {
    return null;
  }

  const hasDestination =
    finalDestination.length > 0;

  return (
    <section className="mt-5 rounded-2xl border border-white/10 bg-slate-900 p-5">

      {/* Header */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-400">
          Passenger Essentials
        </p>

        <h3 className="mt-2 text-xl font-bold text-white">
          Last-Mile Connectivity
        </h3>

        <p className="mt-2 text-sm leading-6 text-slate-400">
          Continue your journey after leaving the
          metro. Search for nearby transport or get
          directions to your final destination.
        </p>
      </div>

      {/* Selected metro station */}
      <div className="mt-5 rounded-xl border border-white/10 bg-slate-950 p-4">

        <p className="text-xs text-slate-400">
          Selected Metro Station
        </p>

        <div className="mt-2 flex items-center gap-3">
          <span className="text-xl">
            🚇
          </span>

          <h4 className="font-bold text-white">
            {station}
          </h4>
        </div>
      </div>

      {/* Nearby transport categories */}
      <div className="mt-6">
        <h4 className="text-base font-bold text-white">
          Find Nearby Transport
        </h4>

        <p className="mt-1 text-xs text-slate-400">
          Open a location search in Google Maps.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">

          {TRANSPORT_OPTIONS.map((option) => (
            <article
              key={option.id}
              className="rounded-xl border border-white/10 bg-slate-950 p-4"
            >
              <div className="flex items-start gap-3">

                <span
                  aria-hidden="true"
                  className="text-2xl"
                >
                  {option.icon}
                </span>

                <div className="min-w-0 flex-1">
                  <h5 className="font-bold text-white">
                    {option.title}
                  </h5>

                  <p className="mt-2 text-sm text-slate-400">
                    {option.description}
                  </p>
                </div>
              </div>

              <a
                href={createSearchUrl(
                  option.search,
                  station
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex rounded-lg border border-white/20 bg-slate-800 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
              >
                Search on Google Maps
              </a>

            </article>
          ))}

        </div>
      </div>

      {/* Final destination planner */}
      <div className="mt-6 rounded-xl border border-white/10 bg-slate-950 p-5">

        <h4 className="text-base font-bold text-white">
          Plan Your Final Destination
        </h4>

        <p className="mt-2 text-sm text-slate-400">
          Enter a nearby office, college,
          residential area, landmark or address.
        </p>

        <label
          htmlFor="last-mile-destination"
          className="mt-5 block text-sm font-semibold text-slate-300"
        >
          Final destination
        </label>

        <input
          id="last-mile-destination"
          type="text"
          value={destination}
          maxLength={160}
          onChange={(event) =>
            setDestination(event.target.value)
          }
          placeholder="Enter your final destination..."
          className="mt-2 w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-red-500"
        />

        <div className="mt-4 flex flex-wrap gap-3">

          {hasDestination ? (
            <>
              <a
                href={createDirectionsUrl(
                  station,
                  finalDestination,
                  "walking"
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white hover:bg-red-500"
              >
                🚶 Walking Directions
              </a>

              <a
                href={createDirectionsUrl(
                  station,
                  finalDestination,
                  "transit"
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex rounded-xl border border-white/20 bg-slate-800 px-4 py-3 text-sm font-bold text-white hover:bg-slate-700"
              >
                🚌 Public Transport
              </a>
            </>
          ) : (
            <p className="text-xs text-slate-400">
              Enter your final destination to
              enable directions.
            </p>
          )}

        </div>

        <p className="mt-4 text-xs leading-5 text-amber-300">
          Route distances, journey times,
          available transport services and fares
          are determined by the external map
          provider, not MetroSangam.
        </p>
      </div>

      {/* Official public transport information */}
      <div className="mt-6 rounded-xl border border-white/10 bg-slate-950 p-4">

        <h4 className="font-bold text-white">
          Delhi Public Transport Information
        </h4>

        <p className="mt-2 text-sm text-slate-400">
          For supported Delhi bus routes and
          schedules, you can also check the
          government's One Delhi application.
        </p>

        <a
          href={ONE_DELHI_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex rounded-lg border border-white/20 bg-slate-800 px-4 py-3 text-sm font-bold text-white hover:bg-slate-700"
        >
          Open One Delhi App Listing
        </a>
      </div>

      {/* Safety and reliability notice */}
      <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">

        <h5 className="text-sm font-bold text-amber-300">
          Travel & Privacy Information
        </h5>

        <p className="mt-2 text-sm leading-6 text-slate-300">
          The nearby transport buttons open
          external searches. They do not confirm
          pickup points, bus frequencies, vehicle
          availability or fares.
        </p>

        <p className="mt-3 text-xs leading-5 text-slate-400">
          This component does not request your
          live device location or send destination
          details to the MetroSangam backend.
          When you open an external map link,
          the selected metro station and any
          entered destination are shared with
          that provider.
        </p>
      </div>

    </section>
  );
}
