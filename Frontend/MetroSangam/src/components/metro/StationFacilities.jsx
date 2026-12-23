
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/metroApi.js";

const API_URL =
  import.meta.env.VITE_STATION_FACILITIES_URL ||
  `${API_BASE_URL}/metro/station-facilities`;

const OFFICIAL_URL =
  "https://new.delhimetrorail.com/en";

const FACILITY_LABELS = {
  lifts: "Lifts",
  escalators: "Escalators",
  toilets: "Toilets",
  parking: "Parking",
  atm: "ATMs",
  accessibleStation: "Accessibility Features",
};

export default function StationFacilities({
  stationName = "",
}) {
  const [response, setResponse] = useState(null);

  const name = stationName.trim();

  useEffect(() => {
    if (!name) return undefined;

    const controller = new AbortController();

    async function fetchFacilities() {
      try {
        const url = new URL(API_URL);

        url.searchParams.set("station", name);

        const result = await fetch(url, {
          signal: controller.signal,
        });

        const payload = await result.json();

        if (!result.ok || !payload.success) {
          throw new Error(
            payload.message ||
              "Unable to load station facilities."
          );
        }

        if (!controller.signal.aborted) {
          setResponse({
            station: name,
            data: payload.data,
            error: "",
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({
            station: name,
            data: null,
            error: error.message,
          });
        }
      }
    }

    fetchFacilities();

    return () => controller.abort();
  }, [name]);

  if (!name) return null;

  // Prevent old station data from being shown
  // when the passenger selects another station.
  const current =
    response?.station === name
      ? response
      : null;

  const loading = current === null;
  const data = current?.data;

  return (
    <section className="mt-5 rounded-2xl border border-white/10 bg-slate-900 p-5">
      <p className="text-xs font-bold uppercase tracking-widest text-red-400">
        Passenger Essentials
      </p>

      <h4 className="mt-2 text-lg font-bold text-white">
        Station Facilities & Accessibility
      </h4>

      <p className="mt-2 text-sm text-slate-400">
        Facility information for {name}.
      </p>

      {loading && (
        <p
          role="status"
          className="mt-4 text-sm text-slate-300"
        >
          Loading facility information...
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

      {data && (
        <>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {Object.entries(FACILITY_LABELS).map(
              ([key, label]) => {
                const listed =
                  data.facilities?.[key] === "listed";

                return (
                  <div
                    key={key}
                    className="rounded-xl border border-white/10 bg-slate-950 p-4"
                  >
                    <p className="font-semibold text-white">
                      {label}
                    </p>

                    <p
                      className={`mt-2 text-sm ${
                        listed
                          ? "text-emerald-300"
                          : "text-amber-300"
                      }`}
                    >
                      {listed
                        ? "Listed by official source"
                        : "Not yet verified"}
                    </p>
                  </div>
                );
              }
            )}
          </div>

          <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <h5 className="text-sm font-bold text-amber-300">
              Facility Information Notice
            </h5>

            <p className="mt-2 text-sm leading-6 text-slate-300">
              {data.message}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              A listed facility is not confirmation
              that it is working or accessible
              at this moment.
            </p>
          </div>

          {data.sourceUrl && (
            <p className="mt-4 text-xs text-slate-400">
              Source: {data.sourceName}
              {data.checkedOn &&
                ` · Checked ${data.checkedOn}`}
            </p>
          )}

          <a
            href={data.sourceUrl || OFFICIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-500"
          >
            Check Official Station Information
          </a>
        </>
      )}
    </section>
  );
}
