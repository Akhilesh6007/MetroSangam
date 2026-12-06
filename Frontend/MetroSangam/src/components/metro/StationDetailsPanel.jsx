
import StationGateGuide from "./StationGateGuide.jsx";

import StationFacilities from "./StationFacilities.jsx";

import LastMileConnections from "./LastMileConnections.jsx";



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

export default function StationDetailsPanel({
  name,
  lines = [],
  position = null,
  onClose,
}) {
  if (!name) return null;

  const uniqueLines = [...new Set(lines)].sort();
  const isInterchange = uniqueLines.length > 1;

  const hasCoordinates =
    Array.isArray(position) &&
    position.length === 2 &&
    position.every(Number.isFinite);

  const latitude = hasCoordinates
    ? position[0].toFixed(5)
    : null;

  const longitude = hasCoordinates
    ? position[1].toFixed(5)
    : null;

  return (
    <section
      aria-label={`${name} station details`}
      className="mt-5 rounded-2xl border border-white/10 bg-slate-950 p-5"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-red-400">
            Metro Station Information
          </p>

          <h3 className="mt-2 text-xl font-bold text-white">
            {name}
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            Delhi-NCR Metro Network
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close station details"
          className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10"
        >
          Close
        </button>
      </div>

      {/* Status */}
      <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white">
          {isInterchange
            ? "Interchange Station"
            : "Metro Station"}
        </span>

        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
          hasCoordinates
            ? "bg-emerald-500/10 text-emerald-300"
            : "bg-amber-500/10 text-amber-300"
        }`}>
          {hasCoordinates
            ? "Mapped Location"
            : "Coordinates Unavailable"}
        </span>
      </div>

      {/* Metro lines */}
      <div className="mt-6">
        <h4 className="text-sm font-bold text-slate-200">
          Available Metro Lines
        </h4>

        <div className="mt-3 flex flex-wrap gap-2">
          {uniqueLines.map((line) => (
            <span
              key={line}
              className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-900 px-3 py-2 text-sm text-slate-200"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{
                  backgroundColor:
                    LINE_COLORS[line] || "#94A3B8",
                }}
              />

              {line}
            </span>
          ))}
        </div>

        {uniqueLines.length === 0 && (
          <p className="mt-2 text-sm text-slate-400">
            Metro line information is unavailable.
          </p>
        )}
      </div>

      {/* Interchange details */}
      {isInterchange && (
        <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <h4 className="font-bold text-amber-300">
            Interchange Station
          </h4>

          <p className="mt-2 text-sm text-slate-300">
            The current network dataset associates
            this station with multiple metro lines.
            Check your selected route for the
            required line change.
          </p>
        </div>
      )}

      {/* Location information */}
      <div className="mt-6">
        <h4 className="text-sm font-bold text-slate-200">
          Map Location
        </h4>

        {hasCoordinates ? (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-900 p-4">
              <p className="text-xs text-slate-400">
                Latitude
              </p>

              <p className="mt-1 font-semibold text-white">
                {latitude}
              </p>
            </div>

            <div className="rounded-xl bg-slate-900 p-4">
              <p className="text-xs text-slate-400">
                Longitude
              </p>

              <p className="mt-1 font-semibold text-white">
                {longitude}
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-sm text-amber-300">
            Geographic coordinates are not
            available in the current dataset.
          </p>
        )}
      </div>

{/* Station Entry and Exit Gate Information */}
          <StationGateGuide stationName={name} />

{/* Phase 13.5: Station Facilities */}
<StationFacilities stationName={name} />


{/* Phase 13.6B: Last-Mile Connectivity */}
<LastMileConnections
  key={name}
  stationName={name}
/>



      {/* Passenger facilities */}
      <div className="mt-6">
        <h4 className="text-sm font-bold text-slate-200">
          Passenger Facilities
        </h4>

        <div className="mt-3 space-y-3 rounded-xl border border-white/10 bg-slate-900 p-4">
          {[
            "Platform numbers",
            "Lifts and escalators",
            "Wheelchair accessibility",
            "Parking and toilets",
            "First and last train timings",
          ].map((item) => (
            <div
              key={item}
              className="flex items-start justify-between gap-3 text-sm"
            >
              <span className="text-slate-300">
                {item}
              </span>

              <span className="shrink-0 text-xs text-amber-300">
                Not verified
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Reliability note */}
      <p className="mt-5 text-xs leading-5 text-amber-300">
        Station lines and coordinates are based
        on MetroSangam's development datasets.
        Facilities, gates, platforms and train
        timings have not yet been verified.
        Confirm current information with
        official metro sources.
      </p>
    </section>
  );
}
