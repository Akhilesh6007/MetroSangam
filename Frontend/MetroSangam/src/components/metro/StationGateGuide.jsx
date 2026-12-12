
/**
 * MetroSangam — Station Gate Guide
 *
 * References from DMRC's published
 * interchange-station facilitation list.
 *
 * This is not a live gate-status feed.
 * It does not list every gate at each station.
 */

const OFFICIAL_SOURCE =
  "https://kiosk.delhimetrorail.com/know-about-interchange-stations";

const STATION_GATE_REFERENCES = {
  "Rajiv Chowk": [
    {
      gate: "Gate No. 7",
      type: "Passenger facilitation reference",
      landmark:
        "Connaught Place A Block, near Baba Kharak Singh Marg",
    },
  ],

  "Hauz Khas": [
    {
      gate: "Gate No. 1",
      type: "Passenger facilitation reference",
      landmark: "Sarvpriya Vihar",
    },
  ],

  "Botanical Garden": [
    {
      gate: "Gate No. 1",
      type: "Entry reference",
      landmark: "Captain Vijayant Thapar Marg",
    },
    {
      gate: "Gate No. 3",
      type: "Exit reference",
      landmark: "Not specified in source",
    },
  ],

  "Rajouri Garden": [
    {
      gate: "Gate No. 1",
      type: "Pink Line reference",
      landmark: "Near Raja Garden Flyover Chowk",
    },
    {
      gate: "Gate No. 1",
      type: "Blue Line reference",
      landmark: "Near MTNL Exchange Office",
    },
  ],

  "Kashmere Gate": [
    {
      gate: "Gate No. 7",
      type: "Passenger facilitation reference",
      landmark: "Near Kashmere Gate Bus Stand",
    },
    {
      gate: "Gate No. 4",
      type: "Passenger facilitation reference",
      landmark: "GT Road and Shamnath Marg",
    },
  ],
};

export default function StationGateGuide({
  stationName = "",
}) {
  const gates =
    STATION_GATE_REFERENCES[stationName] || [];

  return (
    <section className="mt-5 rounded-2xl border border-white/10 bg-slate-900 p-5">

      {/* Header */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-400">
          Passenger Essentials
        </p>

        <h4 className="mt-2 text-lg font-bold text-white">
          Entry & Exit Gate Information
        </h4>

        <p className="mt-2 text-sm text-slate-400">
          Published gate references and nearby
          landmarks for {stationName}.
        </p>
      </div>

      {/* Available gate references */}
      {gates.length > 0 ? (
        <div className="mt-5 space-y-3">
          {gates.map((gate, index) => (
            <article
              key={`${stationName}-${gate.type}-${index}`}
              className="rounded-xl border border-white/10 bg-slate-950 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h5 className="text-base font-bold text-white">
                  {gate.gate}
                </h5>

                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                  Published reference
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-300">
                {gate.type}
              </p>

              <div className="mt-3 rounded-lg bg-slate-900 p-3">
                <p className="text-xs font-semibold text-slate-400">
                  Nearby Landmark
                </p>

                <p className="mt-1 text-sm text-white">
                  {gate.landmark}
                </p>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="font-semibold text-amber-300">
            Gate Information Not Available Yet
          </p>

          <p className="mt-2 text-sm leading-6 text-slate-300">
            MetroSangam does not yet have a
            verified entry or exit gate reference
            for this station.
          </p>
        </div>
      )}

      {/* Official reference */}
      <div className="mt-5">
        <a
          href={OFFICIAL_SOURCE}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500"
        >
          View Official DMRC Gate Reference
        </a>
      </div>

      {/* Data reliability */}
      <p className="mt-4 text-xs leading-5 text-amber-300">
        These are selected gate references from
        DMRC's published interchange information,
        not an exhaustive list of gates.
        Gate operating status, accessibility,
        restrictions and nearby landmarks may
        change. Confirm current signage and
        station announcements before travelling.
      </p>

    </section>
  );
}

