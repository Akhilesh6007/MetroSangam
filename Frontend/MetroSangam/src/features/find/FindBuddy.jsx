
import { useEffect, useState } from "react";
import { tripApi, requestApi } from "../../api/metroApi.js";
import StationAutocomplete from "../../components/metro/StationAutocomplete.jsx";
import RoutePreview from "../../components/metro/RoutePreview.jsx";

import MetroNetworkMap from "../../components/metro/MetroNetworkMap.jsx";


import MetroFareGuide from "../../components/metro/MetroFareGuide.jsx";


import StationFareLookup from "../../components/metro/StationFareLookup.jsx";


import MetroTrainTimings from "../../components/metro/MetroTrainTimings.jsx";

import NearbyMetroStations from "../../components/metro/NearbyMetroStations.jsx";






// The endpoint must return canonical names supported by the metro routing graph.
// Example: { success: true, stations: [{ name: "Rajiv Chowk" }, ...] }
const STATIONS_URL =
  import.meta.env.VITE_METRO_STATIONS_URL ||
  "https://metrosangam-backend.onrender.com/api/metro/stations";

function normalizeStationName(value) {
  return String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}




function getCandidateTripId(match) {
  return (
    match.tripId ||
    match.trip?._id ||
    match.candidateTripId ||
    match.candidateTrip?._id ||
    null
  );
}

export default function FindBuddy({
  trips = [],
  token,
  loadingTrips = false,
  onTripCreated,
}) {
  const [selectedTripId, setSelectedTripId] =
    useState("");

  const [matches, setMatches] = useState([]);
  const [hasSearched, setHasSearched] =
    useState(false);

  const [loadingMatches, setLoadingMatches] =
    useState(false);

  const [creatingTrip, setCreatingTrip] =
    useState(false);

  const [requestingId, setRequestingId] =
    useState(null);

  const [requestedIds, setRequestedIds] =
    useState([]);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [tripForm, setTripForm] = useState({
    sourceStation: "Hauz Khas",
    destinationStation: "Rajiv Chowk",
    departureAt: "",
    description: "MetroSangam commute",
  });

  const [stations, setStations] = useState([]);
  const [stationsLoading, setStationsLoading] = useState(true);
  const [stationsError, setStationsError] = useState("");

  // Fetch once per authenticated session, not once per keystroke.
  useEffect(() => {
    const controller = new AbortController();

    async function loadStations() {
      setStationsLoading(true);
      setStationsError("");

      try {
        const response = await fetch(STATIONS_URL, {
          signal: controller.signal,
          headers: token
            ? { Authorization: `Bearer ${token}` }
            : undefined,
        });

        if (!response.ok) {
          throw new Error(`Station API returned HTTP ${response.status}`);
        }

        const payload = await response.json();
        const items = payload?.stations ?? payload?.data?.stations;

        if (!Array.isArray(items)) {
          throw new Error("Station API must return a stations array.");
        }

        const unique = new Map();
        for (const item of items) {
          const name = typeof item === "string" ? item : item?.name;
          if (typeof name !== "string" || !name.trim()) continue;

          const canonicalName = name.trim();
          const key = normalizeStationName(canonicalName);
          const lines = Array.isArray(item?.lines)
            ? item.lines.filter((line) => typeof line === "string")
            : [];

          if (!unique.has(key)) {
            unique.set(key, { name: canonicalName, lines });
          }
        }

        if (unique.size === 0) {
          throw new Error("No stations returned by the metro routing API.");
        }

        if (!controller.signal.aborted) {
          setStations(
            [...unique.values()].sort((a, b) => a.name.localeCompare(b.name))
          );
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setStations([]);
          setStationsError(
            `${err.message || "Unable to load stations."} Check GET /api/metro/stations.`
          );
        }
      } finally {
        if (!controller.signal.aborted) setStationsLoading(false);
      }
    }

    loadStations();
    return () => controller.abort();
  }, [token]);

  function updateStation(field, name) {
    setTripForm((previous) => ({ ...previous, [field]: name }));
  }

  // Snapshot of the current time for listing
  // upcoming trips during this page session.
  const [initialTime] = useState(() => Date.now());

  const upcomingTrips = trips.filter((trip) => {
    return (
      trip.status === "scheduled" &&
      Date.parse(trip.departureAt) > initialTime
    );
  });

  const activeTripId =
    selectedTripId || upcomingTrips[0]?._id || "";

  function updateTripForm(event) {
    const { name, value } = event.target;

    setTripForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function createTrip(event) {
    event.preventDefault();

    if (creatingTrip) return;

    setError("");
    setNotice("");

    // Only canonical, routable stations supplied by the backend are valid.
    const sourceStation = stations.find(
      (station) =>
        normalizeStationName(station.name) ===
        normalizeStationName(tripForm.sourceStation)
    )?.name;

    const destinationStation = stations.find(
      (station) =>
        normalizeStationName(station.name) ===
        normalizeStationName(tripForm.destinationStation)
    )?.name;

    if (stationsLoading || stationsError || !stations.length) {
      setError("The metro station list is unavailable. Please retry later.");
      return;
    }

    if (!sourceStation || !destinationStation) {
      setError("Choose both stations from the available metro suggestions.");
      return;
    }

    if (sourceStation === destinationStation) {
      setError("Source and destination stations must be different.");
      return;
    }

    const departure = new Date(
      tripForm.departureAt
    );

    if (
      Number.isNaN(departure.getTime()) ||
      departure.getTime() <= Date.now()
    ) {
      setError(
        "Please choose a valid future departure time."
      );
      return;
    }

    setCreatingTrip(true);

    try {
      const response = await tripApi.createTrip(
        {
          sourceStation,
          destinationStation,
          departureAt:
            departure.toISOString(),
          description:
            tripForm.description.trim(),
        },
        token
      );

      if (!response?.trip?._id) {
        throw new Error(
          "Trip created, but its ID was missing from the response."
        );
      }

      onTripCreated?.(response.trip);

      setSelectedTripId(response.trip._id);

      setMatches([]);
      setHasSearched(false);

      setNotice(
        "Trip created successfully. You can now find matching riders."
      );

      setTripForm((previous) => ({
        ...previous,
        departureAt: "",
      }));
    } catch (err) {
      setError(
        err.message || "Unable to create trip."
      );
    } finally {
      setCreatingTrip(false);
    }
  }

  async function findMatches() {
    if (!activeTripId || loadingMatches) {
      return;
    }

    setError("");
    setNotice("");
    setMatches([]);
    setHasSearched(false);
    setLoadingMatches(true);

    try {
      const response = await tripApi.getMatches(
        activeTripId,
        token
      );

      const results =
        response?.matches ??
        response?.data?.matches;

      if (!Array.isArray(results)) {
        throw new Error(
          "The matching API returned an unexpected response. Check the response in the browser Network tab."
        );
      }

      setMatches(results);
      setHasSearched(true);
    } catch (err) {
      setError(
        err.message || "Unable to find matches."
      );
    } finally {
      setLoadingMatches(false);
    }
  }

  async function requestToJoin(match) {
    const candidateTripId =
      getCandidateTripId(match);

    if (!candidateTripId || !activeTripId) {
      setError(
        "The matching response does not contain the required trip ID."
      );
      return;
    }

    if (requestingId) return;

    setRequestingId(candidateTripId);
    setError("");
    setNotice("");

    try {
      await requestApi.send(
        {
          tripId: candidateTripId,
          requesterTripId: activeTripId,
        },
        token
      );

      setRequestedIds((previous) => [
        ...previous,
        candidateTripId,
      ]);

      setNotice(
        "Join request sent successfully!"
      );
    } catch (err) {
      setError(
        err.message || "Unable to send request."
      );
    } finally {
      setRequestingId(null);
    }
  }

  return (
    <div className="space-y-8">

      {/* Page Heading */}

      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-red-400">
          Travel together
        </p>

        <h2 className="mt-2 text-3xl font-black sm:text-4xl">
          Find a Buddy
        </h2>

        <p className="mt-3 text-slate-400">
          Find commuters sharing at least three
          consecutive metro stations in the same
          direction, departing within one hour
          of your journey.
        </p>
      </div>

      {/* Notifications */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200"
        >
          {notice}
        </div>
      )}

      {/* Create Trip */}

      <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h3 className="text-xl font-bold">
          Create a Metro Trip
        </h3>

        <p className="mt-2 text-sm text-slate-400">
          Create an upcoming journey before searching
          for compatible riders.
        </p>

        <form
          onSubmit={createTrip}
          className="mt-6 grid gap-4 md:grid-cols-2"
        >
          <StationAutocomplete
            label="Source station"
            value={tripForm.sourceStation}
            onInputChange={(name) => updateStation("sourceStation", name)}
            onSelect={(station) => updateStation("sourceStation", station.name)}
            stations={stations}
            loading={stationsLoading}
            disabled={creatingTrip || Boolean(stationsError)}
          />

          <StationAutocomplete
            label="Destination station"
            value={tripForm.destinationStation}
            onInputChange={(name) => updateStation("destinationStation", name)}
            onSelect={(station) => updateStation("destinationStation", station.name)}
            stations={stations}
            loading={stationsLoading}
            disabled={creatingTrip || Boolean(stationsError)}
          />

          {stationsError && (
            <p role="alert" className="md:col-span-2 text-sm text-red-400">
              {stationsError}
            </p>
          )}

          {/* Live Metro Route Preview */}
          <RoutePreview
            sourceStation={tripForm.sourceStation}
            destinationStation={tripForm.destinationStation}
            stations={stations}
            token={token}
          />

{/* Phase 13: Passenger Fare Information */}



          <label className="space-y-2 text-sm">
            <span className="font-semibold text-slate-300">
              Departure date and time
            </span>

            <input
              name="departureAt"
              type="datetime-local"
              value={tripForm.departureAt}
              onChange={updateTripForm}
              required
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-red-500 [color-scheme:dark]"
            />
          </label>

          <label className="space-y-2 text-sm">
            <span className="font-semibold text-slate-300">
              Trip description
            </span>

            <input
              name="description"
              value={tripForm.description}
              onChange={updateTripForm}
              required
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-red-500"
            />
          </label>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={
                creatingTrip || stationsLoading ||
                Boolean(stationsError) || stations.length === 0
              }
              className="rounded-xl bg-red-600 px-6 py-3 font-bold transition hover:bg-red-500 disabled:opacity-50"
            >
              {creatingTrip
                ? "Creating trip..."
                : "+ Create Trip"}
            </button>
          </div>
        </form>
      </section>


<MetroNetworkMap
  sourceStation={tripForm.sourceStation}
  destinationStation={tripForm.destinationStation}
/>

{/* Phase 13.6: Nearby Stations and Walking Directions */}
<NearbyMetroStations
  onChooseSource={(stationName) =>
    updateStation("sourceStation", stationName)
  }
/>


        <MetroFareGuide />


{/* DMRC Station-to-Station Fare Lookup */}
      <StationFareLookup
        sourceStation={tripForm.sourceStation}
        destinationStation={tripForm.destinationStation}
      />


{/* Phase 13.3: First and Last Train Information */}
      <MetroTrainTimings
        sourceStation={tripForm.sourceStation}
        destinationStation={tripForm.destinationStation}
      />




      {/* Trip Selection */}

      <section className="rounded-2xl border border-white/10 bg-slate-900 p-6">
        <h3 className="text-xl font-bold">
          Find Matching Riders
        </h3>

        <p className="mt-2 text-sm text-slate-400">
          Select one of your upcoming trips to
          discover compatible commuters.
        </p>

        {loadingTrips ? (
          <p className="mt-6 text-slate-400">
            Loading your trips...
          </p>
        ) : upcomingTrips.length === 0 ? (
          <p className="mt-6 rounded-xl border border-white/10 bg-slate-950 p-4 text-sm text-slate-400">
            You have no upcoming scheduled trips.
            Create a trip using the form above.
          </p>
        ) : (
          <div className="mt-6 flex flex-col gap-4 sm:flex-row">
            <select
              aria-label="Select your trip"
              value={activeTripId}
              onChange={(event) => {
                setSelectedTripId(event.target.value);
                setMatches([]);
                setHasSearched(false);
                setError("");
                setNotice("");
              }}
              className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-white outline-none focus:border-red-500"
            >
              {upcomingTrips.map((trip) => (
                <option
                  key={trip._id}
                  value={trip._id}
                >
                  {trip.sourceStation} →{" "}
                  {trip.destinationStation} (
                  {formatDate(trip.departureAt)})
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={loadingMatches}
              onClick={findMatches}
              className="rounded-xl bg-red-600 px-6 py-3 font-bold transition hover:bg-red-500 disabled:opacity-50"
            >
              {loadingMatches
                ? "Searching..."
                : "Find Matches"}
            </button>
          </div>
        )}
      </section>

      {/* Matching Results */}

      <section className="space-y-4">

        <h3 className="text-xl font-bold">
          Compatible Riders
        </h3>

        {!hasSearched && (
          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6 text-sm text-slate-400">
            Select your trip and click Find Matches
            to load actual results from MetroSangam.
          </div>
        )}

        {hasSearched && matches.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-slate-900 p-6 text-sm text-slate-400">
            No matching riders were found for this
            journey. Try another upcoming trip or
            departure time.
          </div>
        )}

        {matches.map((match, index) => {
          const candidateTripId =
            getCandidateTripId(match);

          const candidateTrip =
            match.trip ||
            match.candidateTrip ||
            match;

          const riderName =
            match.rider?.name ||
            match.user?.name ||
            match.createdBy?.name ||
            match.riderName ||
            "Metro commuter";

          const source =
            candidateTrip.sourceStation ||
            match.sourceStation ||
            "Unknown source";

          const destination =
            candidateTrip.destinationStation ||
            match.destinationStation ||
            "Unknown destination";

          const score =
            match.matchScore ??
            match.score ??
            match.compatibilityScore;

          const sharedStations =
            match.sharedStationCount ??
            match.sharedStations?.length;

          const departure =
            candidateTrip.departureAt ||
            match.departureAt;

          const alreadyRequested =
            requestedIds.includes(
              candidateTripId
            );

          return (
            <article
              key={candidateTripId || index}
              className="rounded-2xl border border-white/10 bg-slate-900 p-6 transition hover:border-red-500/30"
            >
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-red-400">
                    Matching Metro Journey
                  </p>

                  <h4 className="text-lg font-bold">
                    {source} → {destination}
                  </h4>

                  <p className="text-sm text-slate-300">
                    With {riderName}
                  </p>

                  <p className="text-sm text-slate-400">
                    {formatDate(departure)}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {sharedStations != null && (
                      <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                        {sharedStations} shared stations
                      </span>
                    )}

                    {score != null && (
                      <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300">
                        Match score: {score}
                      </span>
                    )}

                    {match.departureDifferenceMinutes != null && (
                      <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">
                        {match.departureDifferenceMinutes} min difference
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    requestToJoin(match)
                  }
                  disabled={
                    !candidateTripId ||
                    alreadyRequested ||
                    requestingId ===
                      candidateTripId
                  }
                  className="shrink-0 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {alreadyRequested
                    ? "Request sent"
                    : requestingId === candidateTripId
                      ? "Sending..."
                      : "Request to Join"}
                </button>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
