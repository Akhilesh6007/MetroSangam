
/**
 * MetroSangam — DMRC Fare Reference
 *
 * Published DMRC standard fare slabs.
 * Revised effective: 25 August 2025.
 *
 * These are distance-based reference fares,
 * NOT station-to-station fare calculations.
 */

export const METRO_FARE_DATA = {
  operator: "DMRC",

  fareType: "Standard single-journey fare",

  effectiveDate: "2025-08-25",

  sourceUrl: "https://delhimetrorail.com/fare",

  slabs: [
    {
      range: "0–2 km",
      minKm: 0,
      maxKm: 2,
      weekdayFare: 11,
      holidayFare: 11,
    },
    {
      range: "2–5 km",
      minKm: 2,
      maxKm: 5,
      weekdayFare: 21,
      holidayFare: 11,
    },
    {
      range: "5–12 km",
      minKm: 5,
      maxKm: 12,
      weekdayFare: 32,
      holidayFare: 21,
    },
    {
      range: "12–21 km",
      minKm: 12,
      maxKm: 21,
      weekdayFare: 43,
      holidayFare: 32,
    },
    {
      range: "21–32 km",
      minKm: 21,
      maxKm: 32,
      weekdayFare: 54,
      holidayFare: 43,
    },
    {
      range: "Above 32 km",
      minKm: 32,
      maxKm: null,
      weekdayFare: 64,
      holidayFare: 54,
    },
  ],

  exclusions: [
    "Airport Express",
    "Aqua Line",
    "Rapid Metro Gurgaon",
    "Operator-specific and special transfer fares",
  ],

  notes: [
    "Weekday fares apply Monday to Saturday.",
    "Special fares apply on Sundays and applicable national holidays.",
    "Journey fares require validated distance or official fare data.",
    "Ticket type and operator-specific discounts may change payable amounts.",
  ],
};
