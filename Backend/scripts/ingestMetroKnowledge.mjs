import "dotenv/config";
import { ingestKnowledgeFile } from "../src/ai/knowledge/ingestionService.js";
import connectDB from "../src/config/database/db.js";

const [filePath, identifier, title, sourceUrl] = process.argv.slice(2);
if (!filePath || !identifier || !title || !sourceUrl) {
  console.error("Usage: node scripts/ingestMetroKnowledge.mjs <file> <identifier> <title> <https-source-url>");
  process.exitCode = 1;
} else {
  await connectDB();
  const result = await ingestKnowledgeFile(filePath, {
    identifier,
    title,
    sourceOrganization: "Delhi Metro Rail Corporation",
    sourceUrl,
    version: new Date().toISOString().slice(0, 10),
    verificationStatus: "verified",
  });
  console.log(JSON.stringify({ documentId: String(result.document._id), chunks: result.chunkCount }));
  process.exitCode = 0;
}
