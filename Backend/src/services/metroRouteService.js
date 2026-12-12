
import {
  METRO_LINES,
  STATION_ALIASES,
  NETWORK_IS_PARTIAL,
} from "../data/delhiMetroRoutes.js";

// Store stations and connections.
const graph = new Map();
const stationLines = new Map();

// Normalize branch labels to the parent line.
function publicLineName(name) {
  if (name === "Blue Line Branch") {
    return "Blue Line";
  }

  if (name === "Green Line Branch") {
    return "Green Line";
  }

  if (name === "Magenta Line North Segment") {
    return "Magenta Line";
  }

  return name;
}

// Normalize names for case-insensitive lookup.
function normalize(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("en-IN")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function ensureStation(name) {
  if (!graph.has(name)) {
    graph.set(name, []);
  }

  if (!stationLines.has(name)) {
    stationLines.set(name, new Set());
  }
}

function addConnection(from, to, line) {
  const edges = graph.get(from);

  const exists = edges.some(
    (edge) =>
      edge.station === to &&
      edge.line === line
  );

  if (!exists) {
    edges.push({ station: to, line });
  }
}

// Build the network from ordered line segments.
for (const [segmentName, stations] of
  Object.entries(METRO_LINES)) {

  if (
    !Array.isArray(stations) ||
    stations.length < 2
  ) {
    throw new Error(
      `Metro route '${segmentName}' must contain at least two stations`
    );
  }

  const line = publicLineName(segmentName);

  for (const station of stations) {
    if (
      typeof station !== "string" ||
      !station.trim()
    ) {
      throw new Error(
        `Invalid station in route '${segmentName}'`
      );
    }

    ensureStation(station);
    stationLines.get(station).add(line);
  }

  for (let i = 0; i < stations.length - 1; i++) {
    const from = stations[i];
    const to = stations[i + 1];

    if (from === to) {
      throw new Error(
        `Consecutive duplicate station: ${from}`
      );
    }

    // Bidirectional rail connections.
    addConnection(from, to, line);
    addConnection(to, from, line);
  }
}

// Canonical station-name lookup.
const stationLookup = new Map();

for (const station of graph.keys()) {
  const key = normalize(station);

  if (
    stationLookup.has(key) &&
    stationLookup.get(key) !== station
  ) {
    throw new Error(
      `Ambiguous canonical station name: ${station}`
    );
  }

  stationLookup.set(key, station);
}

// Register station aliases.
for (const [alias, canonical] of
  Object.entries(STATION_ALIASES)) {

  if (!graph.has(canonical)) {
    throw new Error(
      `Station alias '${alias}' points to missing '${canonical}'`
    );
  }

  const key = normalize(alias);

  if (
    stationLookup.has(key) &&
    stationLookup.get(key) !== canonical
  ) {
    throw new Error(
      `Station alias '${alias}' conflicts with an existing station`
    );
  }

  stationLookup.set(key, canonical);
}

// Return unique station names.
export function getMetroStations() {
  return [...graph.keys()].sort((a, b) =>
    a.localeCompare(b)
  );
}

// Return station names with their metro lines.
export function getMetroStationDetails() {
  return getMetroStations().map((name) => ({
    name,
    lines: [...stationLines.get(name)].sort(),
  }));
}

// Find route minimizing number of rail stops.
// For equal-stop paths, prefer fewer line changes.
export function findMetroRoute(
  sourceInput,
  destinationInput
) {
  if (
    typeof sourceInput !== "string" ||
    typeof destinationInput !== "string"
  ) {
    throw new Error(
      "Source and destination are required"
    );
  }

  const source = stationLookup.get(
    normalize(sourceInput)
  );

  const destination = stationLookup.get(
    normalize(destinationInput)
  );

  if (!source || !destination) {
    throw new Error(
      "Unknown metro station or station not in current dataset"
    );
  }

  if (source === destination) {
    throw new Error(
      "Source and destination must be different"
    );
  }

  // A search state includes the arrival line.
  const separator = "\u0000";

  const makeKey = (station, line) =>
    `${station}${separator}${line}`;

  const startKey = makeKey(source, "");

  const initialState = {
    station: source,
    line: "",
    stops: 0,
    changes: 0,
    previous: null,
  };

  const best = new Map([
    [startKey, initialState],
  ]);

  const pending = [initialState];

  let destinationState = null;

  while (pending.length > 0) {
    pending.sort(
      (a, b) =>
        a.stops - b.stops ||
        a.changes - b.changes
    );

    const currentState = pending.shift();

    const currentKey = makeKey(
      currentState.station,
      currentState.line
    );

    // Skip outdated search states.
    if (best.get(currentKey) !== currentState) {
      continue;
    }

    if (currentState.station === destination) {
      destinationState = currentState;
      break;
    }

    for (const edge of graph.get(
      currentState.station
    )) {
      const stops =
        currentState.stops + 1;

      const changes =
        currentState.changes +
        Number(
          currentState.line !== "" &&
          currentState.line !== edge.line
        );

      const nextKey = makeKey(
        edge.station,
        edge.line
      );

      const old = best.get(nextKey);

      if (
        old &&
        (
          old.stops < stops ||
          (
            old.stops === stops &&
            old.changes <= changes
          )
        )
      ) {
        continue;
      }

      const state = {
        station: edge.station,
        line: edge.line,
        stops,
        changes,
        previous: currentKey,
      };

      best.set(nextKey, state);
      pending.push(state);
    }
  }

  if (!destinationState) {
    throw new Error(
      "No rail-only route found in current dataset (a walking transfer or another operator may be required)"
    );
  }

  // Reconstruct route from selected search states.
  const routeStations = [];
  const segmentLines = [];

  let currentState = destinationState;

  while (currentState) {
    routeStations.push(currentState.station);

    if (currentState.previous !== null) {
      segmentLines.push(currentState.line);

      currentState = best.get(
        currentState.previous
      );
    } else {
      currentState = null;
    }
  }

  routeStations.reverse();
  segmentLines.reverse();

  // Remove consecutive repeated line labels.
  const metroLines = [];

  for (const line of segmentLines) {
    if (metroLines.at(-1) !== line) {
      metroLines.push(line);
    }
  }

  
return {
  sourceStation: source,
  destinationStation: destination,

  routeStations,

  // NEW: Line used for each consecutive station pair.
  segmentLines,

  metroLines,

  stops: routeStations.length - 1,

  interchanges: Math.max(
    0,
    metroLines.length - 1
  ),

  isPartialNetwork: NETWORK_IS_PARTIAL,
};

}
