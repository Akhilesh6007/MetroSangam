
import fs from "node:fs";
import path from "node:path";

import {
  METRO_LINES,
} from "../src/data/delhiMetroRoutes.js";

const dataDir = path.resolve("src/data");

const sourcePath = path.join(
  dataDir,
  "dmrc-osm-stations.source.geojson"
);

const outputPath = path.join(
  dataDir,
  "metroStationCoordinates.candidate.geojson"
);

const reportPath = path.join(
  dataDir,
  "metroStationCoordinates.report.json"
);

function normalize(name) {
  return String(name ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const source = JSON.parse(
  fs.readFileSync(sourcePath, "utf8")
);

if (
  source.type !== "FeatureCollection" ||
  !Array.isArray(source.features)
) {
  throw new Error("Invalid source GeoJSON");
}

// Unique station names from MetroSangam.
const stationNames = [
  ...new Set(Object.values(METRO_LINES).flat()),
].sort((a, b) => a.localeCompare(b));

// Build an index by normalized station name.
const sourceIndex = new Map();

for (const feature of source.features) {
  const name = feature?.properties?.name;
  const coordinates = feature?.geometry?.coordinates;

  if (
    typeof name !== "string" ||
    feature?.geometry?.type !== "Point" ||
    !Array.isArray(coordinates) ||
    coordinates.length < 2
  ) {
    continue;
  }

  const [longitude, latitude] = coordinates;

  // Broad Delhi-NCR coordinate sanity check.
  if (
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude) ||
    longitude < 76 ||
    longitude > 79 ||
    latitude < 27 ||
    latitude > 30
  ) {
    continue;
  }

  const key = normalize(name);

  if (!sourceIndex.has(key)) {
    sourceIndex.set(key, []);
  }

  sourceIndex.get(key).push(feature);
}

const matched = [];
const missing = [];
const ambiguous = [];

for (const name of stationNames) {
  const candidates = sourceIndex.get(normalize(name)) ?? [];

  if (candidates.length === 0) {
    missing.push(name);
    continue;
  }

  if (candidates.length > 1) {
    ambiguous.push(name);
    continue;
  }

  const feature = candidates[0];

  matched.push({
    type: "Feature",
    properties: {
      name,
      sourceName: feature.properties.name,
      source: "OpenStreetMap",
      matchMethod: "normalized-name",
      verified: false,
    },
    geometry: {
      type: "Point",
      coordinates: feature.geometry.coordinates.slice(0, 2),
    },
  });
}

const output = {
  type: "FeatureCollection",
  features: matched,
};

const report = {
  totalMetroSangamStations: stationNames.length,
  sourceFeatures: source.features.length,
  matched: matched.length,
  missing,
  ambiguous,
  requiresManualVerification: true,
};

fs.writeFileSync(
  outputPath,
  JSON.stringify(output, null, 2)
);

fs.writeFileSync(
  reportPath,
  JSON.stringify(report, null, 2)
);

console.log("================================");
console.log("METROSANGAM COORDINATE AUDIT");
console.log("================================");

console.log(
  "Total stations:",
  report.totalMetroSangamStations
);

console.log("Matched:", report.matched);
console.log("Missing:", missing.length);
console.log("Ambiguous:", ambiguous.length);

console.log("\nMissing stations:", missing);
console.log("\nAmbiguous stations:", ambiguous);

console.log("\nCandidate GeoJSON:", outputPath);
console.log("Validation report:", reportPath);

console.log("\nManual verification required.");
