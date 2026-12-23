import Trip from "../../models/Trip.js";
import { findMetroRoute, getMetroStationDetails, getMetroStations } from "../../services/metroRouteService.js";
import { getStationFacilities } from "../../data/metroStationFacilities.js";
import { evaluateTripMatch, MATCH_WINDOW_MS } from "../../services/matchingService.js";
import { createEmbeddingProvider } from "../providers/embeddingProvider.js";
import { getAiConfig } from "../config.js";
import { searchKnowledge } from "../knowledge/vectorSearch.js";

const stationNames = getMetroStations();
const findStationInText = (text, offset = 0) => stationNames.findIndex((name) => text.toLocaleLowerCase("en-IN").indexOf(name.toLocaleLowerCase("en-IN"), offset) >= 0);

function extractPair(question) {
  const lower = question.toLocaleLowerCase("en-IN");
  const matches = stationNames.map((name) => ({ name, index: lower.indexOf(name.toLocaleLowerCase("en-IN")) })).filter((item) => item.index >= 0).sort((a, b) => a.index - b.index);
  return matches.length >= 2 ? [matches[0].name, matches[1].name] : [null, null];
}

async function findTravelBuddies(userId) {
  const trips = await Trip.find({ createdBy: userId, status: "scheduled", departureAt: { $gt: new Date() } }).sort({ departureAt: 1 }).limit(10).lean();
  if (!trips.length) return [];
  const mine = trips[0];
  const candidates = await Trip.find({ _id: { $ne: mine._id }, createdBy: { $ne: userId }, status: "scheduled", departureAt: { $gte: new Date(new Date(mine.departureAt).getTime() - MATCH_WINDOW_MS), $lte: new Date(new Date(mine.departureAt).getTime() + MATCH_WINDOW_MS) }, routeStations: { $in: mine.routeStations } }).populate("createdBy", "name verificationStatus").limit(100).lean();
  return candidates.map((candidate) => evaluateTripMatch(mine, candidate)).filter(Boolean).slice(0, 20);
}

export function inferTools(question) {
  const text = question.toLocaleLowerCase("en-IN");
  const [sourceStation, destinationStation] = extractPair(question);
  if (sourceStation && destinationStation && /(route|go|travel|journey|metro|from|to)/i.test(text)) return [{ name: "findMetroRoute", args: { sourceStation, destinationStation } }];
  const stationIndex = findStationInText(question);
  if (stationIndex >= 0 && /(station|facility|lift|escalator|access|parking|toilet)/i.test(text)) return [{ name: "getStationDetails", args: { station: stationNames[stationIndex] } }];
  if (/(buddy| साथी|saathi|commuter|match|travel partner)/i.test(text)) return [{ name: "findTravelBuddies", args: {} }];
  if (/(rule|luggage|accessibility|passenger|safety|faq|knowledge|procedure|facility)/i.test(text)) return [{ name: "searchMetroKnowledge", args: { query: question } }];
  return [];
}

export async function executeTool(name, args, { userId }) {
  if (name === "findMetroRoute") return { name, data: findMetroRoute(args.sourceStation, args.destinationStation) };
  if (name === "getStationDetails") {
    const detail = getMetroStationDetails().find((item) => item.name === args.station);
    return { name, data: { ...detail, facilities: getStationFacilities(args.station) } };
  }
  if (name === "findTravelBuddies") return { name, data: await findTravelBuddies(userId) };
  if (name === "getUserTrips") return { name, data: await Trip.find({ createdBy: userId }).sort({ departureAt: -1 }).limit(20).lean() };
  if (name === "searchMetroKnowledge") {
    const provider = createEmbeddingProvider(getAiConfig());
    if (!provider) return { name, data: [] };
    const [embedding] = await provider.embedTexts([args.query]);
    const config = getAiConfig();
    const rows = await searchKnowledge({ embedding, model: provider.model, dimensions: provider.dimensions, mode: config.vectorMode, indexName: config.vectorIndexName });
    return { name, data: rows.map((row) => ({ text: row.text, score: row.score, source: { title: row.document.title, url: row.document.sourceUrl, identifier: row.document.identifier, version: row.document.version } })) };
  }
  throw new Error("Unsupported AI tool");
}

export { extractPair };
