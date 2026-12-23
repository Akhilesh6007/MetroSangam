
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/metroApi.js";

const FARE_API_URL =
  import.meta.env.VITE_METRO_FARE_URL ||
  `${API_BASE_URL}/metro/fare-slabs`;

export default function MetroFareGuide() {
  const [fareData, setFareData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadFares() {
      try {
        const response = await fetch(FARE_API_URL, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Unable to load fare information.");
        }

        const payload = await response.json();

        if (
          !payload.success ||
          !Array.isArray(payload.data?.slabs)
        ) {
          throw new Error("Invalid fare API response.");
        }

        if (!controller.signal.aborted) {
          setFareData(payload.data);
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      }
    }

    loadFares();

    return () => controller.abort();
  }, []);

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-red-400">
          Passenger Essentials
        </p>

        <h3 className="mt-2 text-xl font-bold text-white">
          Delhi Metro Fare Information
        </h3>

        <p className="mt-2 text-sm text-slate-400">
          Published DMRC standard distance-based fare
          chart. These are reference prices, not
          a calculated fare for your selected trip.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-500/10 p-4 text-sm text-red-300"
        >
          {error}
        </p>
      )}

      {!fareData && !error && (
        <p role="status" className="mt-4 text-sm text-slate-400">
          Loading fare information...
        </p>
      )}

      {fareData && (
        <>
          <div className="mt-5 overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950 text-slate-300">
                <tr>
                  <th className="px-4 py-3">
                    Distance
                  </th>
                  <th className="px-4 py-3">
                    Mon–Sat
                  </th>
                  <th className="px-4 py-3">
                    Sunday / Holiday
                  </th>
                </tr>
              </thead>

              <tbody>
                {fareData.slabs.map((slab, index) => (
                  <tr
                    key={slab.range}
                    className={
                      index % 2 === 0
                        ? "bg-slate-900"
                        : "bg-slate-950/60"
                    }
                  >
                    <td className="px-4 py-3 text-white">
                      {slab.range}
                    </td>

                    <td className="px-4 py-3 font-semibold text-white">
                      ₹{slab.weekdayFare}
                    </td>

                    <td className="px-4 py-3 font-semibold text-emerald-300">
                      ₹{slab.holidayFare}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <h4 className="text-sm font-bold text-amber-300">
              Fare calculation notice
            </h4>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              MetroSangam does not yet have verified
              journey distances for calculating
              station-to-station ticket prices.
              Airport Express and other operator-specific
              journeys may have different fares.
            </p>
          </div>

          <div className="mt-5">
            <a
              href={fareData.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500"
            >
              Check Official DMRC Fares
            </a>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Published revision: {fareData.effectiveDate}.
            Confirm current fares with DMRC before purchasing.
          </p>
        </>
      )}
    </section>
  );
}
