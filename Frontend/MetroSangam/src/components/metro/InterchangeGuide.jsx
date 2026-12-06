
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

function getLineColor(line) {
  return LINE_COLORS[line] || "#94A3B8";
}

export default function InterchangeGuide({ route }) {
  if (!route) {
    return null;
  }

  const stations = route.routeStations;
  const lines = route.segmentLines;

  const valid =
    Array.isArray(stations) &&
    stations.length >= 2 &&
    Array.isArray(lines) &&
    lines.length === stations.length - 1 &&
    lines.every(
      (line) =>
        typeof line === "string" &&
        line.length > 0
    );

  if (!valid) {
    return (
      <section className="rounded-xl border border-amber-500/20 bg-slate-900 p-4">
        <h4 className="font-bold text-white">
          Interchange Navigation
        </h4>

        <p className="mt-2 text-sm text-amber-300">
          Detailed line information is unavailable.
          Check that your backend route API returns
          segmentLines.
        </p>
      </section>
    );
  }

  // Identify line changes at intermediate stations.
  const interchanges = [];

  for (let i = 1; i < stations.length - 1; i++) {
    const previousLine = lines[i - 1];
    const nextLine = lines[i];

    if (previousLine !== nextLine) {
      interchanges.push({
        station: stations[i],
        fromLine: previousLine,
        toLine: nextLine,
        nextStation: stations[i + 1],
      });
    }
  }

  const boardingLine = lines[0];
  const nextStation = stations[1];
  const destination = stations.at(-1);

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-950 p-5">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-lg font-bold text-white">
            Smart Interchange Navigation
          </h4>

          <p className="mt-1 text-sm text-slate-400">
            Step-by-step guidance for your metro journey.
          </p>
        </div>

        <span className="rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300">
          {interchanges.length} line changes
        </span>
      </div>

      <div className="mt-5 space-y-4">

        {/* STEP 1: Board Metro */}
        <div className="rounded-xl border border-emerald-500/20 bg-slate-900 p-4">

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
              1
            </span>

            <h5 className="font-bold text-emerald-300">
              Board Metro
            </h5>
          </div>

          <p className="mt-3 text-sm text-slate-300">
            Start your journey at
          </p>

          <p className="mt-1 font-bold text-white">
            {stations[0]}
          </p>

          <div className="mt-3 flex items-center gap-2">
            <span
              className="h-3 w-3 rounded-full"
              style={{
                backgroundColor: getLineColor(
                  boardingLine
                ),
              }}
            />

            <span className="text-sm font-semibold text-white">
              {boardingLine}
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-400">
            Travel toward the next station:
            {" "}
            <strong className="text-white">
              {nextStation}
            </strong>
          </p>
        </div>

        {/* INTERCHANGE STEPS */}
        {interchanges.map((interchange, index) => (
          <div
            key={`${interchange.station}-${index}`}
            className="rounded-xl border border-amber-500/25 bg-slate-900 p-4"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500 text-sm font-bold text-slate-950">
                {index + 2}
              </span>

              <h5 className="font-bold text-amber-300">
                Change Metro Line
              </h5>
            </div>

            <p className="mt-3 text-sm text-slate-400">
              Interchange at
            </p>

            <p className="mt-1 text-lg font-bold text-white">
              {interchange.station}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">

              <span className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-3 py-2 text-sm text-white">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    backgroundColor:
                      getLineColor(interchange.fromLine),
                  }}
                />
                {interchange.fromLine}
              </span>

              <span className="text-amber-300">
                →
              </span>

              <span className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-3 py-2 text-sm text-white">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    backgroundColor:
                      getLineColor(interchange.toLine),
                  }}
                />
                {interchange.toLine}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-300">
              Follow signs for
              {" "}
              <strong>
                {interchange.toLine}
              </strong>.
            </p>

            <p className="mt-2 text-sm text-slate-400">
              After changing lines, travel toward
              {" "}
              <strong className="text-white">
                {interchange.nextStation}
              </strong>.
            </p>
          </div>
        ))}

        {/* DIRECT JOURNEY */}
        {interchanges.length === 0 && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <p className="text-sm font-semibold text-emerald-300">
              Direct journey
            </p>

            <p className="mt-2 text-sm text-slate-300">
              No metro line changes are required
              on the calculated route.
            </p>
          </div>
        )}

        {/* FINAL STEP */}
        <div className="rounded-xl border border-red-500/20 bg-slate-900 p-4">

          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
              {interchanges.length + 2}
            </span>

            <h5 className="font-bold text-red-300">
              Arrive at Destination
            </h5>
          </div>

          <p className="mt-3 text-lg font-bold text-white">
            {destination}
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Exit the metro at your destination station.
          </p>
        </div>

      </div>

      {/* Data reliability warning */}
      <p className="mt-4 text-xs leading-5 text-amber-300">
        Navigation is based on MetroSangam's
        development route graph. The next-station
        direction is shown, but exact platform
        numbers, walking paths and live service
        changes are not yet verified.
      </p>

    </section>
  );
}
