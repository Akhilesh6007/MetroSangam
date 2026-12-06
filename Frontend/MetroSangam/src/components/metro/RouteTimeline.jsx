
const LINE_COLORS = {
  "Red Line": "#EF4444",
  "Yellow Line": "#EAB308",
  "Blue Line": "#3B82F6",
  "Green Line": "#22C55E",
  "Violet Line": "#8B5CF6",
  "Pink Line": "#EC4899",
  "Magenta Line": "#C026D3",
  "Grey Line": "#9CA3AF",
  "Airport Express": "#F97316",
  "Aqua Line": "#06B6D4",
  "Rapid Metro Gurgaon": "#14B8A6",
};

function getLineColor(line) {
  return LINE_COLORS[line] || "#94A3B8";
}

export default function RouteTimeline({ route }) {
  const routeStations = route?.routeStations ?? [];
  const segmentLines = route?.segmentLines ?? [];

  if (!Array.isArray(routeStations) ||
      routeStations.length === 0) {
    return null;
  }

  const hasSegmentData =
    Array.isArray(segmentLines) &&
    segmentLines.length === routeStations.length - 1;

  return (
    <details className="rounded-xl border border-white/10 p-4">
      <summary className="cursor-pointer font-semibold text-white">
        View Metro Journey ({routeStations.length} stations)
      </summary>

      {!hasSegmentData && (
        <p className="mt-3 text-xs text-amber-300">
          Detailed line information is not yet available.
          Restart the backend after adding segmentLines.
        </p>
      )}

      <ol className="mt-6">
        {routeStations.map((station, index) => {
          const incomingLine =
            hasSegmentData && index > 0
              ? segmentLines[index - 1]
              : null;

          const outgoingLine =
            hasSegmentData &&
            index < routeStations.length - 1
              ? segmentLines[index]
              : null;

          const isInterchange =
            Boolean(
              incomingLine &&
              outgoingLine &&
              incomingLine !== outgoingLine
            );

          const isStart = index === 0;
          const isDestination =
            index === routeStations.length - 1;

          const currentColor = getLineColor(
            outgoingLine || incomingLine
          );

          return (
            <li
              key={`${station}-${index}`}
              className="flex gap-4"
            >
              {/* Route line and station marker */}
              <div className="flex w-5 shrink-0 flex-col items-center">
                <span
                  className="mt-1 h-4 w-4 shrink-0 rounded-full border-4 bg-slate-950"
                  style={{
                    borderColor: currentColor,
                  }}
                />

                {!isDestination && (
                  <span
                    className="my-1 min-h-10 w-1 flex-1 rounded-full"
                    style={{
                      backgroundColor: getLineColor(
                        outgoingLine
                      ),
                    }}
                  />
                )}
              </div>

              {/* Station information */}
              <div className="min-w-0 flex-1 pb-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold text-white">
                    {station}
                  </p>

                  {isStart && (
                    <span className="rounded-full bg-emerald-500/15 px-2 py-1 text-xs text-emerald-300">
                      Start
                    </span>
                  )}

                  {isDestination && (
                    <span className="rounded-full bg-red-500/15 px-2 py-1 text-xs text-red-300">
                      Destination
                    </span>
                  )}

                  {isInterchange && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-1 text-xs font-semibold text-amber-300">
                      Interchange
                    </span>
                  )}
                </div>

                {isInterchange && (
                  <div className="mt-2 rounded-lg border border-amber-500/20 bg-amber-500/10 p-3">
                    <p className="text-xs font-semibold text-amber-300">
                      Change Metro Line
                    </p>

                    <p className="mt-1 text-sm text-slate-200">
                      {incomingLine}
                      {" → "}
                      {outgoingLine}
                    </p>
                  </div>
                )}

                {outgoingLine && (
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: getLineColor(
                          outgoingLine
                        ),
                      }}
                    />

                    <span className="text-xs text-slate-400">
                      {isStart
                        ? `Board ${outgoingLine}`
                        : `Continue on ${outgoingLine}`}
                    </span>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
