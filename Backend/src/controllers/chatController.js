
import TripRequest from "../models/TripRequest.js";
import Message from "../models/Message.js";

import { chatRoom } from "../socket/chatSocket.js";

const MAX_RECEIPT_BATCH_SIZE = 50;

function isValidId(id) {
  return (
    typeof id === "string" &&
    /^[a-f0-9]{24}$/i.test(id)
  );
}

function getReceiptStatus(message) {
  if (message.readAt) return "read";
  if (message.deliveredAt) return "delivered";
  return "sent";
}

function serializeReceipt(message) {
  return {
    messageId: String(message._id),
    status: getReceiptStatus(message),
    deliveredAt: message.deliveredAt ?? null,
    readAt: message.readAt ?? null,
  };
}

// Bounded pagination
function getPagination(query) {
  const pageInput = query.page ?? "1";
  const limitInput = query.limit ?? "20";

  if (
    typeof pageInput !== "string" ||
    typeof limitInput !== "string" ||
    !/^[1-9]\d*$/.test(pageInput) ||
    !/^[1-9]\d*$/.test(limitInput)
  ) {
    return null;
  }

  const page = Number(pageInput);
  const limit = Number(limitInput);

  if (
    !Number.isSafeInteger(page) ||
    page > 10000 ||
    !Number.isSafeInteger(limit) ||
    limit > 50
  ) {
    return null;
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

// Verify accepted request and current user's membership
async function findAuthorizedConversation(
  requestId,
  userId
) {
  return TripRequest.findOne({
    _id: requestId,
    status: "accepted",
    $or: [
      { requester: userId },
      { recipient: userId },
    ],
  })
    .select("_id requester recipient trip status")
    .lean();
}

// GET /api/chats
export async function getConversations(req, res, next) {
  try {
    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const filter = {
      status: "accepted",
      $or: [
        { requester: req.userId },
        { recipient: req.userId },
      ],
    };

    const [requests, total] = await Promise.all([
      TripRequest.find(filter)
        .select(
          "trip requester recipient status createdAt updatedAt"
        )
        .sort({ updatedAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .populate([
          {
            path: "requester",
            select: "name verificationStatus",
          },
          {
            path: "recipient",
            select: "name verificationStatus",
          },
          {
            path: "trip",
            select:
              "sourceStation destinationStation departureAt metroLines",
          },
        ])
        .lean(),

      TripRequest.countDocuments(filter),
    ]);

    const conversations = await Promise.all(
      requests.map(async (request) => {
        const requesterId = String(
          request.requester?._id ??
          request.requester
        );

        const isRequester =
          requesterId === String(req.userId);

        const otherPerson = isRequester
          ? request.recipient
          : request.requester;

        const latestMessage = await Message.findOne({
          tripRequest: request._id,
        })
          .select("sender content createdAt")
          .sort({ createdAt: -1, _id: -1 })
          .lean();

        return {
          requestId: String(request._id),

          participant: {
            name:
              otherPerson?.name ??
              "MetroSangam Rider",
            verificationStatus:
              otherPerson?.verificationStatus ??
              "unverified",
          },

          trip: request.trip
            ? {
                sourceStation:
                  request.trip.sourceStation,
                destinationStation:
                  request.trip.destinationStation,
                departureAt:
                  request.trip.departureAt,
                metroLines:
                  request.trip.metroLines,
              }
            : null,

          status: request.status,

          lastMessage: latestMessage
            ? {
                content:
                  latestMessage.content.slice(0, 120),
                createdAt:
                  latestMessage.createdAt,
                sentByMe:
                  String(latestMessage.sender) ===
                  String(req.userId),
              }
            : null,
        };
      })
    );

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(
          total / pagination.limit
        ),
      },
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/chats/:requestId/messages
export async function getMessages(req, res, next) {
  try {
    const { requestId } = req.params;

    if (!isValidId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const pagination = getPagination(req.query);

    if (!pagination) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters",
      });
    }

    const conversation =
      await findAuthorizedConversation(
        requestId,
        req.userId
      );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const filter = {
      tripRequest: conversation._id,
    };

    const [messages, total] = await Promise.all([
      Message.find(filter)
        .select(
          "sender content createdAt deliveredAt readAt"
        )
        .sort({ createdAt: -1, _id: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit)
        .lean(),

      Message.countDocuments(filter),
    ]);

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      conversationId: String(
        conversation._id
      ),
      order: "newest_first",
      messages: messages.map((message) => ({
        id: String(message._id),
        senderId: String(message.sender),
        content: message.content,
        createdAt: message.createdAt,
        deliveredAt: message.deliveredAt ?? null,
        readAt: message.readAt ?? null,
        status: getReceiptStatus(message),
      })),
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        totalPages: Math.ceil(
          total / pagination.limit
        ),
      },
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/chats/:requestId/receipts
export async function updateMessageReceipts(
  req,
  res,
  next
) {
  try {
    const { requestId } = req.params;
    const { messageIds, status } = req.body || {};

    if (!isValidId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    if (
      !Array.isArray(messageIds) ||
      messageIds.length === 0 ||
      messageIds.length > MAX_RECEIPT_BATCH_SIZE ||
      !messageIds.every(isValidId) ||
      !["delivered", "read"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid receipt details",
      });
    }

    const uniqueMessageIds = [...new Set(messageIds)];
    const conversation = await findAuthorizedConversation(
      requestId,
      req.userId
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const messageFilter = {
      _id: { $in: uniqueMessageIds },
      tripRequest: conversation._id,
    };

    const matchedMessages = await Message.find(
      messageFilter
    )
      .select("_id sender")
      .lean();

    // Use one generic response for missing or cross-conversation
    // IDs so callers cannot probe unrelated message existence.
    if (matchedMessages.length !== uniqueMessageIds.length) {
      return res.status(404).json({
        success: false,
        message: "Messages not found in conversation",
      });
    }

    if (
      matchedMessages.some(
        (message) =>
          String(message.sender) === String(req.userId)
      )
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Only message recipients can update receipts",
      });
    }

    const timestamp = new Date();
    const recipientFilter = {
      ...messageFilter,
      sender: { $ne: req.userId },
    };

    if (status === "read") {
      await Message.updateMany(
        recipientFilter,
        [
          {
            $set: {
              deliveredAt: {
                $ifNull: ["$deliveredAt", timestamp],
              },
              readAt: {
                $ifNull: ["$readAt", timestamp],
              },
            },
          },
        ],
        { updatePipeline: true }
      );
    } else {
      await Message.updateMany(
        {
          ...recipientFilter,
          deliveredAt: null,
          readAt: null,
        },
        { $set: { deliveredAt: timestamp } }
      );
    }

    const authoritativeMessages = await Message.find(
      messageFilter
    )
      .select("_id deliveredAt readAt")
      .lean();

    const receipts = authoritativeMessages.map(
      serializeReceipt
    );

    try {
      const io = req.app?.get?.("io");

      if (io) {
        for (const receiptStatus of [
          "delivered",
          "read",
        ]) {
          const ids = receipts
            .filter(
              (receipt) =>
                receipt.status === receiptStatus
            )
            .map((receipt) => receipt.messageId);

          if (ids.length > 0) {
            io.to(chatRoom(requestId)).emit(
              "chat:receipt:updated",
              {
                requestId,
                messageIds: ids,
                status: receiptStatus,
                timestamp: timestamp.toISOString(),
              }
            );
          }
        }
      }
    } catch (error) {
      console.error(
        "Receipt notification failed:",
        error.message
      );
    }

    res.set("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      requestId: String(conversation._id),
      receipts,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/chats/:requestId/messages
export async function sendMessage(req, res, next) {
  try {
    const { requestId } = req.params;
    const { content } = req.body || {};

    if (!isValidId(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    if (typeof content !== "string") {
      return res.status(400).json({
        success: false,
        message: "Message content is required",
      });
    }

    const cleanedContent = content.trim();

    if (
      cleanedContent.length === 0 ||
      cleanedContent.length > 2000
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Message must contain 1 to 2000 characters",
      });
    }

    // A user may send messages only in
    // their own accepted conversations.
    const conversation =
      await findAuthorizedConversation(
        requestId,
        req.userId
      );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    // Sender identity always comes from JWT.
    const message = await Message.create({
      tripRequest: conversation._id,
      sender: req.userId,
      content: cleanedContent,
    });


try {
  const io = req.app?.get?.("io");

  if (io) {
    io.to(chatRoom(requestId)).emit("chat:updated", {
      requestId,
    });
  }
} catch (error) {
  console.error(
    "Chat notification failed:",
    error.message
  );
}


    res.set("Cache-Control", "no-store");

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: {
        id: String(message._id),
        conversationId: String(
          conversation._id
        ),
        senderId: String(message.sender),
        content: message.content,
        createdAt: message.createdAt,
        deliveredAt: message.deliveredAt ?? null,
        readAt: message.readAt ?? null,
        status: getReceiptStatus(message),
      },
    });
  } catch (error) {
    next(error);
  }
}
