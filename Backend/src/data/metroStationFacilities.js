
/**
 * MetroSangam — Station Facilities
 *
 * Use only published, station-specific records.
 *
 * "listed" means a source mentions the facility.
 * "unknown" means it has not been verified.
 *
 * This is NOT a live operational-status feed.
 */

export const FACILITY_TYPES = [
  "lifts",
  "escalators",
  "toilets",
  "parking",
  "atm",
  "accessibleStation",
];

export const STATION_FACILITY_RECORDS = {
  "Millennium City Centre Gurugram": {
    sourceUrl:
      "https://delhimetrorail.com/station/HCC",

    sourceName: "Delhi Metro Rail Corporation",

    checkedOn: "2026-12-03",

    facilities: {
      lifts: "listed",
      escalators: "listed",
      toilets: "listed",
      parking: "listed",
      atm: "listed",
      accessibleStation: "listed",
    },
  },
};

/**
 * Return facility data for a canonical station.
 * Missing data is unknown, never "not available".
 */
export function getStationFacilities(stationName) {
  const record =
    STATION_FACILITY_RECORDS[stationName] ?? null;

  const facilities = {};

  for (const type of FACILITY_TYPES) {
    facilities[type] =
      record?.facilities?.[type] === "listed"
        ? "listed"
        : "unknown";
  }

  return {
    stationName,
    status: record ? "published" : "unverified",
    facilities,

    sourceName: record?.sourceName ?? null,
    sourceUrl: record?.sourceUrl ?? null,
    checkedOn: record?.checkedOn ?? null,

    isLiveStatus: false,

    message: record
      ? "Published facility references are available. Live operating status is not verified."
      : "Station-specific facility information has not yet been verified.",
  };
}
