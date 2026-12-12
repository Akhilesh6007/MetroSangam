
const MIN_SHARED_STATIONS = 3;
export const MATCH_WINDOW_MS = 60 * 60 * 1000;

function ownerId(value) {
  return String(value?._id ?? value ?? "");
}

/**
 * Find the longest consecutive, same-direction
 * station segment shared by two routes.
 *
 * Time complexity: O(n * m)
 * Space complexity: O(m)
 */
export function getSharedSegment(first, second) {
  if (
    !Array.isArray(first) ||
    !Array.isArray(second) ||
    first.some((s) => typeof s !== "string") ||
    second.some((s) => typeof s !== "string")
  ) {
    return { stations: [], count: 0 };
  }

  const a = first.map((s) => s.trim().toLowerCase());
  const b = second.map((s) => s.trim().toLowerCase());

  const dp = new Array(b.length + 1).fill(0);

  let bestLength = 0;
  let bestEnd = 0;

  for (let i = 1; i <= a.length; i++) {
    for (let j = b.length; j >= 1; j--) {
      dp[j] = a[i - 1] === b[j - 1]
        ? dp[j - 1] + 1
        : 0;

      if (dp[j] > bestLength) {
        bestLength = dp[j];
        bestEnd = i;
      }
    }
  }

  return {
    stations: first.slice(
      bestEnd - bestLength,
      bestEnd
    ),
    count: bestLength,
  };
}

/**
 * Compare two trips.
 * Returns null when they do not meet the rules.
 */
export function evaluateTripMatch(myTrip, otherTrip) {
  if (
    !myTrip ||
    !otherTrip ||
    myTrip.status !== "scheduled" ||
    otherTrip.status !== "scheduled"
  ) {
    return null;
  }

  const myOwner = ownerId(myTrip.createdBy);
  const otherOwner = ownerId(otherTrip.createdBy);

  if (
    !myOwner ||
    !otherOwner ||
    myOwner === otherOwner ||
    String(myTrip._id) === String(otherTrip._id)
  ) {
    return null;
  }

  const myTime = new Date(myTrip.departureAt).getTime();
  const otherTime = new Date(otherTrip.departureAt).getTime();

  if (!Number.isFinite(myTime) ||
      !Number.isFinite(otherTime)) {
    return null;
  }

  const difference = Math.abs(myTime - otherTime);

  if (difference > MATCH_WINDOW_MS) {
    return null;
  }

  const shared = getSharedSegment(
    myTrip.routeStations,
    otherTrip.routeStations
  );

  if (shared.count < MIN_SHARED_STATIONS) {
    return null;
  }

  const longestRoute = Math.max(
    myTrip.routeStations.length,
    otherTrip.routeStations.length
  );

  const routeSimilarity =
    shared.count / longestRoute;

  const timeSimilarity =
    1 - difference / MATCH_WINDOW_MS;

  // Heuristic: 70% route, 30% departure time
  const matchScore = Math.round(
    100 * (
      0.7 * routeSimilarity +
      0.3 * timeSimilarity
    )
  );

  const rider = otherTrip.createdBy;

  return {
    tripId: String(otherTrip._id),
    rider: {
      name: rider?.name || "MetroSangam Rider",
      verificationStatus:
        rider?.verificationStatus === "verified"
          ? "verified"
          : "unverified",
    },
    sourceStation: otherTrip.sourceStation,
    destinationStation: otherTrip.destinationStation,
    departureAt: otherTrip.departureAt,
    metroLines: otherTrip.metroLines,
    sharedStations: shared.stations,
    sharedStationCount: shared.count,
    departureDifferenceMinutes: Math.round(
      difference / 60000
    ),
    matchScore,
    scoreType: "heuristic",
  };
}
