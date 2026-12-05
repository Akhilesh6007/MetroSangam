
import test from "node:test";
import assert from "node:assert/strict";

import {
  getMetroStations,
  getMetroStationDetails,
  findMetroRoute,
} from "../src/services/metroRouteService.js";

const route = (a, b) =>
  findMetroRoute(a, b);

test(
  "expanded catalog has many deduplicated stations",
  () => {
    const stations = getMetroStations();

    assert.ok(stations.length >= 250);

    assert.equal(
      stations.length,
      new Set(stations).size
    );

    for (const station of [
      "Rajiv Chowk",
      "Kashmere Gate",
      "Vaishali",
      "Deepali Chowk",
      "Noida Sector 51",
    ]) {
      assert.ok(
        stations.includes(station),
        station
      );
    }

    assert.ok(!stations.includes("Soorghat"));
  }
);

test(
  "legacy names resolve to canonical stations",
  () => {
    const result = route("AIIMS", "INA");

    assert.deepEqual(
      result.routeStations,
      ["A.I.I.M.S.", "Dilli Haat - INA"]
    );

    assert.equal(result.stops, 1);

    assert.equal(
      route(
        "Udyog Bhawan",
        "Rajiv Chowk"
      ).sourceStation,
      "Seva Teerth"
    );
  }
);

test(
  "classic Yellow Line trip still works",
  () => {
    const result = route(
      "Hauz Khas",
      "Rajiv Chowk"
    );

    assert.equal(result.stops, 9);

    assert.deepEqual(
      result.metroLines,
      ["Yellow Line"]
    );
  }
);

test(
  "branch labels do not create false interchanges",
  () => {
    assert.deepEqual(
      route("Yamuna Bank", "Vaishali").metroLines,
      ["Blue Line"]
    );

    assert.deepEqual(
      route(
        "Kirti Nagar",
        "Brigadier Hoshiyar Singh"
      ).metroLines,
      ["Green Line"]
    );
  }
);

test(
  "Magenta northern segment stays separate",
  () => {
    const result = route(
      "Deepali Chowk",
      "Majlis Park"
    );

    assert.equal(result.stops, 6);

    assert.deepEqual(
      result.metroLines,
      ["Magenta Line"]
    );
  }
);

test(
  "Pink Line ring closing connection exists",
  () => {
    const result = route(
      "Yamuna Vihar",
      "Maujpur - Babarpur"
    );

    assert.equal(result.stops, 1);

    assert.deepEqual(
      result.metroLines,
      ["Pink Line"]
    );
  }
);

test(
  "Airport Express uses New Delhi interchange",
  () => {
    const result = route(
      "New Delhi Airport Express Terminal",
      "IGI Airport"
    );

    assert.equal(
      result.sourceStation,
      "New Delhi"
    );

    assert.deepEqual(
      result.metroLines,
      ["Airport Express"]
    );
  }
);

test(
  "Aqua Line has no imaginary railway transfer",
  () => {
    assert.equal(
      route(
        "Noida Sector 51",
        "Depot Station"
      ).stops,
      20
    );

    assert.throws(
      () => route(
        "Noida Sector 52",
        "Noida Sector 51"
      ),
      /No rail-only route/
    );
  }
);

test(
  "station details include interchange lines",
  () => {
    const entries = getMetroStationDetails();

    assert.deepEqual(
      entries.find(
        (x) => x.name === "Rajiv Chowk"
      )?.lines,
      ["Blue Line", "Yellow Line"]
    );
  }
);

test(
  "invalid and identical endpoints are rejected",
  () => {
    assert.throws(
      () => route(
        "Missing Fake Station",
        "Rajiv Chowk"
      ),
      /Unknown metro station/
    );

    assert.throws(
      () => route(
        "AIIMS",
        "A.I.I.M.S."
      ),
      /must be different/
    );
  }
);
