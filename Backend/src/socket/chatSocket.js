
import TripRequest from "../models/TripRequest.js";

// Private room naming convention
export const chatRoom = (requestId) =>
  `chat:${requestId}`;

export const TYPING_INACTIVITY_MS = 2200;
export const TYPING_RATE_LIMIT_MS = 250;

// MongoDB ObjectId validation
function isValidId(value) {
  return (
    typeof value === "string" &&
    /^[a-f\d]{24}$/i.test(value)
  );
}

/**
 * Configure secure Socket.IO authentication
 * and private chat rooms.
 *
 * authenticateToken must verify the existing
 * JWT signature and expiry and return the
 * authenticated user's MongoDB ID.
 */
export function registerChatSocket(
  io,
  { authenticateToken }
) {
  if (typeof authenticateToken !== "function") {
    throw new Error(
      "A JWT authentication function is required"
    );
  }

  // Track active sockets per user and conversation so
  // one browser tab cannot clear another tab's status.
  const activeTypers = new Map();

  // 1. Authenticate every Socket.IO connection.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (
        typeof token !== "string" ||
        !token.trim()
      ) {
        return next(
          new Error("Authentication required")
        );
      }

      const userId = await authenticateToken(
        token.trim()
      );

      if (!isValidId(userId)) {
        return next(
          new Error("Invalid or expired access token")
        );
      }

      socket.data.userId = userId;

      next();
    } catch {
      next(
        new Error("Invalid or expired access token")
      );
    }
  });

  // 2. Handle authenticated connections.
  io.on("connection", (socket) => {
    console.log(
      "Authenticated socket connected:",
      socket.id
    );

    const typingStates = new Map();

    function typingKey(requestId) {
      return `${requestId}:${socket.data.userId}`;
    }

    function replyFor(acknowledgement) {
      return typeof acknowledgement === "function"
        ? acknowledgement
        : () => {};
    }

    async function isAcceptedParticipant(requestId) {
      return TripRequest.exists({
        _id: requestId,
        status: "accepted",
        $or: [
          { requester: socket.data.userId },
          { recipient: socket.data.userId },
        ],
      });
    }

    function stopTyping(requestId) {
      const state = typingStates.get(requestId);

      if (!state) return;

      clearTimeout(state.timeout);
      typingStates.delete(requestId);

      const key = typingKey(requestId);
      const activeSockets = activeTypers.get(key);

      if (activeSockets) {
        activeSockets.delete(socket.id);

        if (activeSockets.size === 0) {
          activeTypers.delete(key);

          socket.to(chatRoom(requestId)).emit(
            "chat:typing",
            {
              requestId,
              userId: socket.data.userId,
              isTyping: false,
            }
          );
        }
      }
    }

    // 3. Join an accepted trip conversation.
    socket.on(
      "chat:join",
      async (payload, acknowledgement) => {
        const reply = replyFor(acknowledgement);

        const requestId = payload?.requestId;

        if (!isValidId(requestId)) {
          return reply({
            success: false,
            message: "Invalid trip request ID",
          });
        }

        try {
          // Verify acceptance and membership
          // using trusted server-side identity.
          const allowed = await isAcceptedParticipant(
            requestId
          );

          if (!allowed) {
            return reply({
              success: false,
              message:
                "Conversation unavailable or access denied",
            });
          }

          await socket.join(
            chatRoom(requestId)
          );

          reply({
            success: true,
            message: "Conversation joined",
          });
        } catch (error) {
          console.error(
            "Chat room authorization failed:",
            error.message
          );

          reply({
            success: false,
            message: "Unable to join conversation",
          });
        }
      }
    );

    // 4. Relay throttled typing activity only after
    // revalidating accepted-conversation membership.
    socket.on(
      "chat:typing:start",
      async (payload, acknowledgement) => {
        const reply = replyFor(acknowledgement);
        const requestId = payload?.requestId;

        if (!isValidId(requestId)) {
          return reply({
            success: false,
            message: "Invalid trip request ID",
          });
        }

        const room = chatRoom(requestId);

        if (!socket.rooms.has(room)) {
          stopTyping(requestId);
          return reply({
            success: false,
            message:
              "Conversation unavailable or access denied",
          });
        }

        const previousState = typingStates.get(requestId);
        const now = Date.now();

        if (
          previousState &&
          now - previousState.lastActivity <
            TYPING_RATE_LIMIT_MS
        ) {
          return reply({
            success: false,
            message: "Typing update rate limited",
          });
        }

        try {
          const allowed = await isAcceptedParticipant(
            requestId
          );

          if (!allowed) {
            stopTyping(requestId);
            return reply({
              success: false,
              message:
                "Conversation unavailable or access denied",
            });
          }

          if (previousState) {
            clearTimeout(previousState.timeout);
          }

          const timeout = setTimeout(
            () => stopTyping(requestId),
            TYPING_INACTIVITY_MS
          );

          typingStates.set(requestId, {
            lastActivity: now,
            timeout,
          });

          const key = typingKey(requestId);
          const activeSockets =
            activeTypers.get(key) || new Set();

          activeSockets.add(socket.id);
          activeTypers.set(key, activeSockets);

          // socket.to excludes the typing sender.
          socket.to(room).emit("chat:typing", {
            requestId,
            userId: socket.data.userId,
            isTyping: true,
          });

          reply({ success: true });
        } catch {
          stopTyping(requestId);
          reply({
            success: false,
            message: "Unable to update typing status",
          });
        }
      }
    );

    socket.on(
      "chat:typing:stop",
      (payload, acknowledgement) => {
        const reply = replyFor(acknowledgement);
        const requestId = payload?.requestId;

        if (!isValidId(requestId)) {
          return reply({
            success: false,
            message: "Invalid trip request ID",
          });
        }

        stopTyping(requestId);
        reply({ success: true });
      }
    );

    // 5. Leave a conversation room.
    socket.on("chat:leave", (payload) => {
      const requestId = payload?.requestId;

      if (isValidId(requestId)) {
        stopTyping(requestId);
        socket.leave(chatRoom(requestId));
      }
    });

    // Clear state while rooms are still available for
    // sender-excluding stop notifications.
    socket.on("disconnecting", () => {
      for (const requestId of typingStates.keys()) {
        stopTyping(requestId);
      }
    });

    // 6. Connection cleanup.
    socket.on("disconnect", () => {
      console.log(
        "Socket disconnected:",
        socket.id
      );
    });
  });
}
