export function createMockProvider() {
  return {
    name: "mock",
    async generate({ question, toolResults = [], knowledge = [] }) {
      const route = toolResults.find((item) => item.name === "findMetroRoute")?.data;
      const buddies = toolResults.find((item) => item.name === "findTravelBuddies")?.data;
      const station = toolResults.find((item) => item.name === "getStationDetails")?.data;
      const answer = route
        ? `Route: ${route.sourceStation} to ${route.destinationStation}. ${route.stops} stops via ${route.metroLines.join(", ")}. This uses the current MetroSangam reference network.`
        : station
          ? `${station.name} is served by ${station.lines.join(", ")}. Facility status is reference-only, not live.`
          : buddies
            ? buddies.length ? `I found ${buddies.length} compatible travel buddy option(s). Matches use shared consecutive stations and departure-time proximity.` : "No compatible travel buddies were found for your upcoming trips."
            : knowledge.length ? knowledge.map((item) => item.text).join("\n\n") : "I could not verify that from the available MetroSangam data.";
      return {
        text: answer,
        structuredResponse: { type: route ? "route" : station ? "station" : buddies ? "buddyRecommendations" : knowledge.length ? "knowledge" : "insufficient", question },
        usage: { inputTokens: Math.ceil(question.length / 4), outputTokens: Math.ceil(answer.length / 4) },
      };
    },
  };
}
