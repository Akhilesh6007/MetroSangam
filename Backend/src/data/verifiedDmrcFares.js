
/**
 * MetroSangam — Verified Station-Pair Fares
 *
 * Add records ONLY after checking them against
 * an authorized, current DMRC source.
 *
 * Each record must contain:
 *
 * sourceStation: canonical station name
 * destinationStation: canonical station name
 * weekdayFare: INR amount
 * holidayFare: INR amount
 * verifiedOn: YYYY-MM-DD
 * sourceUrl: official source URL
 *
 * Keep this list empty until verified records
 * are available. Never estimate using stop counts.
 */

export const VERIFIED_DMRC_FARES = [];
