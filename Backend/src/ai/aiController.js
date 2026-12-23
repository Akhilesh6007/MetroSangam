import AIConversation from "./models/AIConversation.js";
import AIConversationMessage from "./models/AIConversationMessage.js";
import { getAiStatus } from "./config.js";
import { processChat } from "./chatService.js";

const idPattern = /^[a-f\d]{24}$/i;

export function getStatus(_req, res) { return res.status(200).json({ success: true, status: getAiStatus() }); }

export async function createConversation(req, res, next) {
  try {
    const conversation = await AIConversation.create({ user: req.userId, title: typeof req.body?.title === "string" ? req.body.title.trim().slice(0, 120) : undefined });
    return res.status(201).json({ success: true, conversation: { id: String(conversation._id), title: conversation.title, createdAt: conversation.createdAt, messageCount: 0 } });
  } catch (error) { return next(error); }
}

export async function listConversations(req, res, next) {
  try {
    const page = Number(req.query.page || 1); const limit = Math.min(Number(req.query.limit || 20), 50);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1) return res.status(400).json({ success: false, message: "Invalid pagination parameters" });
    const filter = { user: req.userId };
    const [items, total] = await Promise.all([AIConversation.find(filter).sort({ updatedAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(), AIConversation.countDocuments(filter)]);
    return res.json({ success: true, conversations: items.map((item) => ({ id: String(item._id), title: item.title, lastMessageAt: item.lastMessageAt, messageCount: item.messageCount })), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) { return next(error); }
}

export async function getConversation(req, res, next) {
  try {
    if (!idPattern.test(req.params.id)) return res.status(400).json({ success: false, message: "Invalid conversation ID" });
    const conversation = await AIConversation.findOne({ _id: req.params.id, user: req.userId }).lean();
    if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found" });
    const messages = await AIConversationMessage.find({ conversation: conversation._id, user: req.userId }).sort({ createdAt: 1, _id: 1 }).lean();
    return res.json({ success: true, conversation: { id: String(conversation._id), title: conversation.title, createdAt: conversation.createdAt, messageCount: conversation.messageCount }, messages: messages.map((item) => ({ id: String(item._id), role: item.role, content: item.content, structuredResponse: item.structuredResponse, sources: item.sourceReferences, toolCalls: item.toolCalls, createdAt: item.createdAt })) });
  } catch (error) { return next(error); }
}

export async function deleteConversation(req, res, next) {
  try {
    if (!idPattern.test(req.params.id)) return res.status(400).json({ success: false, message: "Invalid conversation ID" });
    const conversation = await AIConversation.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!conversation) return res.status(404).json({ success: false, message: "Conversation not found" });
    await AIConversationMessage.deleteMany({ conversation: conversation._id, user: req.userId });
    return res.json({ success: true, message: "Conversation deleted" });
  } catch (error) { return next(error); }
}

export async function chat(req, res, next) {
  try {
    const message = req.body?.message;
    if (typeof message !== "string" || !message.trim() || message.trim().length > 2000) return res.status(400).json({ success: false, message: "Message must contain 1 to 2000 characters" });
    if (req.body?.conversationId && !idPattern.test(req.body.conversationId)) return res.status(400).json({ success: false, message: "Invalid conversation ID" });
    const result = await processChat({ userId: req.userId, conversationId: req.body.conversationId, message: message.trim(), signal: req.signal });
    return res.status(200).json({ success: true, ...result });
  } catch (error) { return next(error); }
}
