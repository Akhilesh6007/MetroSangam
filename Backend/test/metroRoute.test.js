
import test from "node:test";
import assert from "node:assert/strict";

import {
  getMetroStations,
  findMetroRoute,
} from "../src/services/metroRouteService.js";

// Test 1: Station catalog
test("Station catalog loads", () => {
  const stations = getMetroStations();

  assert.ok(stations.length > 0);
  assert.ok(stations.includes("Hauz Khas"));
  assert.ok(stations.includes("Rajiv Chowk"));
});

// Test 2: Calculate a metro route
test("Calculates Hauz Khas to Rajiv Chowk", () => {
  const route = findMetroRoute(
    "Hauz Khas",
    "Rajiv Chowk"
  );

  assert.equal(route.sourceStation, "Hauz Khas");
  assert.equal(route.destinationStation, "Rajiv Chowk");
  assert.equal(route.stops, 9);
  assert.equal(route.interchanges, 0);

  assert.deepEqual(route.metroLines, [
    "Yellow Line",
  ]);

  assert.equal(route.routeStations.length, 10);
});

// Test 3: Reverse journey
test("Supports reverse journeys", () => {
  const route = findMetroRoute(
    "AIIMS",
    "Hauz Khas"
  );

  assert.deepEqual(route.routeStations, [
    "A.I.I.M.S.",
    "Green Park",
    "Hauz Khas",
  ]);

  assert.equal(route.stops, 2);
  assert.equal(route.interchanges, 0);
});

// Test 4: Case-insensitive search
test("Supports case-insensitive station lookup", () => {
  const route = findMetroRoute(
    "hauz khas",
    "aiims"
  );

  assert.equal(route.stops, 2);
  assert.equal(route.destinationStation, "A.I.I.M.S.");
});

// Test 5: Invalid station
test("Rejects an unknown station", () => {
  assert.throws(
    () => findMetroRoute("Unknown Station", "AIIMS"),
    /Unknown metro station/
  );
});

// Test 6: Identical stations
test("Rejects identical stations", () => {
  assert.throws(
    () => findMetroRoute("AIIMS", "AIIMS"),
    /must be different/
  );
});
