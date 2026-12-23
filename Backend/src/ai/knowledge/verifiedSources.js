// Production ingestion allowlist. Content must still be retrieved and checksum-verified
// by an authorized operator before a document is marked verified.
export const VERIFIED_METRO_SOURCES = Object.freeze([
  {
    identifier: "dmrc-passenger-information",
    title: "Delhi Metro Rail Corporation passenger information",
    sourceOrganization: "Delhi Metro Rail Corporation",
    sourceUrl: "https://delhimetrorail.com/",
    permittedContentType: ["text/plain", "text/markdown", "application/pdf"],
  },
  {
    identifier: "dmrc-station-information",
    title: "Delhi Metro Rail Corporation station information",
    sourceOrganization: "Delhi Metro Rail Corporation",
    sourceUrl: "https://delhimetrorail.com/station/",
    permittedContentType: ["text/plain", "text/markdown", "application/pdf"],
  },
]);

export function isVerifiedSourceUrl(sourceUrl) {
  return VERIFIED_METRO_SOURCES.some((source) => sourceUrl.startsWith(source.sourceUrl));
}
