import AIConversation from "./models/AIConversation.js";
import AIConversationMessage from "./models/AIConversationMessage.js";
import { getAiConfig } from "./config.js";
import { AiError } from "./errors.js";
import { createProvider } from "./providers/geminiProvider.js";
import { executeTool, inferTools } from "./tools/toolRegistry.js";

export async function processChat({ userId, conversationId, message, signal }) {
  const config = getAiConfig();
  if (!config.enabled) throw new AiError("AI Copilot is disabled", 503, "AI_DISABLED");
  const provider = createProvider(config);
  if (!provider) throw new AiError("AI provider is not configured", 503, "AI_UNCONFIGURED");
  let conversation = conversationId ? await AIConversation.findOne({ _id: conversationId, user: userId }) : null;
  if (conversationId && !conversation) throw new AiError("Conversation not found", 404, "CONVERSATION_NOT_FOUND");
  if (!conversation) conversation = await AIConversation.create({ user: userId, title: message.slice(0, 80) });
  const history = await AIConversationMessage.find({ conversation: conversation._id }).sort({ createdAt: -1 }).limit(12).lean();
  const toolResults = [];
  const tools = inferTools(message).slice(0, config.maxToolCalls);
  for (const tool of tools) {
    try { toolResults.push({ ...(await executeTool(tool.name, tool.args, { userId })), args: tool.args }); }
    catch (error) { toolResults.push({ name: tool.name, error: "Tool result unavailable" }); }
  }
  const knowledge = toolResults.find((item) => item.name === "searchMetroKnowledge")?.data || [];
  const result = await provider.generate({ question: message, history, toolResults, knowledge, signal });
  const sources = knowledge.map((item) => item.source).filter(Boolean);
  await AIConversationMessage.create({ conversation: conversation._id, user: userId, role: "user", content: message });
  await AIConversationMessage.create({ conversation: conversation._id, user: userId, role: "assistant", content: result.text, structuredResponse: result.structuredResponse, sourceReferences: sources, toolCalls: toolResults.map((item) => ({ name: item.name, args: item.args, ok: !item.error })), usage: result.usage });
  await AIConversation.updateOne({ _id: conversation._id }, { $set: { lastMessageAt: new Date() }, $inc: { messageCount: 2 } });
  return { conversationId: String(conversation._id), answer: result.text, structuredResponse: result.structuredResponse, sources, toolResults: toolResults.map(({ name, data, error }) => ({ name, data, error })) };
}
