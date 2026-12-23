
import { useEffect, useState } from "react";
import { API_BASE_URL } from "../../api/metroApi.js";

const API_URL =
  import.meta.env.VITE_METRO_JOURNEY_FARE_URL ||
  `${API_BASE_URL}/metro/journey-fare`;

const OFFICIAL_URL =
  "https://new.delhimetrorail.com/en";

export default function StationFareLookup({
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
    source.toLowerCase() !== destination.toLowerCase();

  const key = JSON.stringify([source, destination]);

  useEffect(() => {
    if (!ready) return undefined;

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const url = new URL(API_URL);
        url.searchParams.set("sourceStation", source);
        url.searchParams.set("destinationStation", destination);

        const result = await fetch(url, {
          signal: controller.signal,
        });

        const payload = await result.json();

        if (!result.ok || !payload.success) {
          throw new Error(
            payload.message || "Unable to check fare"
          );
        }

        if (!controller.signal.aborted) {
          setResponse({
            key,
            data: payload,
            error: "",
          });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({
            key,
            data: null,
            error: error.message,
          });
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [ready, source, destination, key]);

  // Never display the previous journey's fare
  // when station selections change.
  const current =
    ready && response?.key === key
      ? response
      : null;

  const loading = ready && current === null;
  const fareData = current?.data;

  async function copyJourney() {
    if (!ready) return;

    try {
      await navigator.clipboard.writeText(
        `Source: ${source}\nDestination: ${destination}`
      );
      setCopyMessage("Station names copied.");
    } catch {
      setCopyMessage("Unable to copy station names.");
    }
  }

  return (
    <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
      <p className="text-xs font-bold uppercase tracking-widest text-red-400">
        Passenger Essentials
      </p>

      <h3 className="mt-2 text-xl font-bold text-white">
        Station-to-Station Fare Lookup
      </h3>

      <p className="mt-2 text-sm text-slate-400">
        Check the fare for your selected metro journey.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-950 p-4">
          <p className="text-xs text-slate-400">
            Source Station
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
          Select two different metro stations.
        </p>
      )}

      {loading && (
        <p role="status" className="mt-4 text-sm text-slate-300">
          Checking available fare information...
        </p>
      )}

      {current?.error && (
        <p role="alert" className="mt-4 text-sm text-red-300">
          {current.error}
        </p>
      )}

      {fareData?.status === "verified" && (
        <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <p className="text-sm font-semibold text-emerald-300">
            Verified Fare Record
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-400">
                Monday–Saturday
              </p>
              <p className="text-2xl font-bold text-white">
                ₹{fareData.fare.weekdayFare}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Sunday / Applicable Holiday
              </p>
              <p className="text-2xl font-bold text-white">
                ₹{fareData.fare.holidayFare}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Verified on {fareData.verifiedOn}.
            Confirm current ticket prices before purchase.
          </p>
        </div>
      )}

      {fareData?.status === "unavailable" && (
        <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="font-semibold text-amber-300">
            Fare Not Available Yet
          </p>

          <p className="mt-2 text-sm text-slate-300">
            We have not verified the fare for this
            station pair. Please check the official
            DMRC journey planner.
          </p>
        </div>
      )}

      {fareData?.status === "unsupported" && (
        <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <p className="font-semibold text-amber-300">
            Operator-Specific Fare
          </p>

          <p className="mt-2 text-sm text-slate-300">
            This journey may require a different
            fare calculation. Check the relevant
            metro operator before purchasing.
          </p>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={copyJourney}
          disabled={!ready}
          className="rounded-xl border border-white/20 bg-slate-800 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
        >
          Copy Station Names
        </button>

        <a
          href={OFFICIAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white hover:bg-red-500"
        >
          Check Official DMRC Fare
        </a>
      </div>

      {copyMessage && (
        <p role="status" className="mt-3 text-xs text-slate-300">
          {copyMessage}
        </p>
      )}

      <p className="mt-4 text-xs text-amber-300">
        MetroSangam shows prices only when an
        authenticated source record has been
        manually verified. No fare is estimated
        from metro stop counts.
      </p>
    </section>
  );
}
