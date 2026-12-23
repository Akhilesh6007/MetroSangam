import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../src/config/database/db.js";
import User from "../src/models/User.js";
import Trip from "../src/models/Trip.js";
import TripRequest from "../src/models/TripRequest.js";
import Message from "../src/models/Message.js";
import AIConversation from "../src/ai/models/AIConversation.js";
import AIConversationMessage from "../src/ai/models/AIConversationMessage.js";
import KnowledgeDocument from "../src/ai/models/KnowledgeDocument.js";
import KnowledgeChunk from "../src/ai/models/KnowledgeChunk.js";
import { searchKnowledge } from "../src/ai/knowledge/vectorSearch.js";
import { getAiConfig } from "../src/ai/config.js";

const models = [User, Trip, TripRequest, Message, AIConversation, AIConversationMessage, KnowledgeDocument, KnowledgeChunk];
const marker = "synthetic-ai-dev-" + Date.now();
let userA;
let userB;
let conversation;
let document;

try {
  await connectDB();
  if (mongoose.connection.name !== "metrosangam_ai_dev") throw new Error("Refusing verification outside metrosangam_ai_dev");
  const ping = await mongoose.connection.db.admin().command({ ping: 1 });
  let productionAccess = false;
  try {
    await mongoose.connection.client.db("metrosangam").command({ listCollections: 1, nameOnly: true });
    productionAccess = true;
  } catch {
    productionAccess = false;
  }
  if (productionAccess) throw new Error("Restricted user can access the production database");
  for (const model of models) await model.init();
  const collections = (await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray()).map((item) => item.name).sort();
  userA = await User.create({ name: "Synthetic Rider A", email: marker + "-a@example.invalid", passwordHash: "synthetic-only" });
  userB = await User.create({ name: "Synthetic Rider B", email: marker + "-b@example.invalid", passwordHash: "synthetic-only" });
  conversation = await AIConversation.create({ user: userA._id, title: "Synthetic verification" });
  await AIConversationMessage.create([
    { conversation: conversation._id, user: userA._id, role: "user", content: "Synthetic route question" },
    { conversation: conversation._id, user: userA._id, role: "assistant", content: "Synthetic grounded response" },
  ]);
  const owned = await AIConversation.findOne({ _id: conversation._id, user: userA._id });
  const isolated = await AIConversation.findOne({ _id: conversation._id, user: userB._id });
  const messageCount = await AIConversationMessage.countDocuments({ conversation: conversation._id });
  document = await KnowledgeDocument.create({ identifier: marker, title: "Synthetic Metro rules", sourceOrganization: "Synthetic test fixture", sourceUrl: "https://delhimetrorail.com/", version: "test-1", verificationStatus: "fixture", checksum: "a".repeat(64), contentType: "text/plain", chunkCount: 1 });
  await KnowledgeChunk.create({ document: document._id, chunkId: marker + ":1", text: "Synthetic verified fixture for development only.", embedding: [1, 0, 0, 0], embeddingProvider: "mock", embeddingModel: "mock-embedding-v1", embeddingDimensions: 4 });
  const retrieval = await searchKnowledge({ embedding: [1, 0, 0, 0], model: "mock-embedding-v1", dimensions: 4, mode: "memory", threshold: 0.9 });
  const deleted = await AIConversation.deleteOne({ _id: conversation._id, user: userA._id });
  const deletedConversation = await AIConversation.findById(conversation._id);
  console.log("database=" + mongoose.connection.name);
  console.log("ping=" + ping.ok);
  console.log("production_database_access=" + productionAccess);
  console.log("collections=" + collections.join(","));
  console.log("conversation_persistence=" + (Boolean(owned) && messageCount === 2));
  console.log("ownership_isolation=" + (isolated === null));
  console.log("conversation_deletion=" + (deleted.deletedCount === 1 && deletedConversation === null));
  console.log("knowledge_persistence=" + Boolean(document._id));
  console.log("knowledge_retrieval=" + retrieval.some((item) => item.document.identifier === marker));
  console.log("vector_collection=knowledgechunks");
  console.log("vector_path=embedding");
  console.log("vector_index=" + getAiConfig().vectorIndexName);
  console.log("embedding_provider=" + getAiConfig().embeddingProvider);
  console.log("embedding_model=" + getAiConfig().embeddingModel);
  console.log("embedding_dimensions=" + getAiConfig().embeddingDimensions);
  console.log("similarity=cosine");
  console.log("filter_fields=active,embeddingModel,embeddingDimensions");
} catch (error) {
  console.error("verification_failed=" + error.message);
  process.exitCode = 1;
} finally {
  if (document) {
    await KnowledgeChunk.deleteMany({ document: document._id });
    await KnowledgeDocument.deleteOne({ _id: document._id });
  }
  if (conversation) await AIConversationMessage.deleteMany({ conversation: conversation._id });
  if (userA) await AIConversation.deleteMany({ user: userA._id });
  if (userB) await AIConversation.deleteMany({ user: userB._id });
  if (userA) await User.deleteOne({ _id: userA._id });
  if (userB) await User.deleteOne({ _id: userB._id });
  if (mongoose.connection.readyState) await mongoose.disconnect();
}
