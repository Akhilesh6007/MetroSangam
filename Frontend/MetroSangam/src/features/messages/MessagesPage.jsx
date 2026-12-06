
import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  "https://metrosangam-backend.onrender.com";

import { useEffect, useRef, useState } from "react";

import { chatApi } from "../../api/metroApi.js";




function formatDate(value) {
  if (!value) return "Time unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Time unavailable";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatTime(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function parseConversations(response) {
  const conversations = response?.conversations;

  if (!Array.isArray(conversations)) {
    throw new Error(
      "Unexpected conversation response from the server."
    );
  }

  return conversations;
}

function parseMessages(response) {
  const messages = response?.messages;

  if (!Array.isArray(messages)) {
    throw new Error(
      "Unexpected message history response."
    );
  }

  // Backend returns newest messages first.
  // Reverse for natural top-to-bottom reading.
  return [...messages].reverse();
}

const RECEIPT_RANK = {
  sent: 0,
  delivered: 1,
  read: 2,
};

function getMessageStatus(message) {
  if (message?.readAt || message?.status === "read") {
    return "read";
  }

  if (
    message?.deliveredAt ||
    message?.status === "delivered"
  ) {
    return "delivered";
  }

  return "sent";
}

function mergeReceiptState(current, incoming) {
  if (!current) return incoming;

  const currentStatus = getMessageStatus(current);
  const incomingStatus = getMessageStatus(incoming);

  if (
    RECEIPT_RANK[incomingStatus] <
    RECEIPT_RANK[currentStatus]
  ) {
    return {
      ...current,
      ...incoming,
      deliveredAt: current.deliveredAt,
      readAt: current.readAt,
      status: currentStatus,
    };
  }

  return {
    ...current,
    ...incoming,
    deliveredAt:
      current.deliveredAt ?? incoming.deliveredAt ?? null,
    readAt: current.readAt ?? incoming.readAt ?? null,
    status: incomingStatus,
  };
}

function mergeLoadedMessages(currentMessages, loadedMessages) {
  const currentById = new Map(
    currentMessages.map((message) => [message.id, message])
  );

  return loadedMessages.map((message) =>
    mergeReceiptState(currentById.get(message.id), message)
  );
}

function applyReceiptUpdates(messages, receipts) {
  const receiptById = new Map(
    receipts.map((receipt) => [
      receipt.messageId,
      receipt,
    ])
  );

  return messages.map((message) => {
    const receipt = receiptById.get(message.id);
    return receipt
      ? mergeReceiptState(message, receipt)
      : message;
  });
}

export default function MessagesPage({
  token,
  userId,
  onOpenRequests,
}) {
  const [conversations, setConversations] =
    useState([]);

  const [selectedId, setSelectedId] =
    useState("");

  const [messages, setMessages] = useState([]);

  const [draft, setDraft] = useState("");

  const [loadingConversations, setLoadingConversations] =
    useState(true);

  const [loadingMessages, setLoadingMessages] =
    useState(false);

  const [sending, setSending] = useState(false);

  const [error, setError] = useState("");
  const [messageError, setMessageError] =
    useState("");

  const [listRefresh, setListRefresh] = useState(0);
  const [historyRefresh, setHistoryRefresh] =
    useState(0);


  const chatHistoryRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);
  const socketTypingControllerRef = useRef(null);
  const draftValueRef = useRef("");
  const remoteTypingTimeoutRef = useRef(null);
  const deliveryPendingRef = useRef(new Set());
  const readPendingRef = useRef(new Set());


  const selectedConversation =
    conversations.find(
      (conversation) =>
        conversation.requestId === selectedId
    );


  const [realtime, setRealtime] = useState({
    requestId: null,
    status: "connecting",
  });
  const [remoteTyping, setRemoteTyping] =
    useState(null);

  // Keep automatic scrolling enabled for a newly
  // selected conversation until its history renders.
  useEffect(() => {
    shouldAutoScrollRef.current = true;
  }, [selectedId]);

  // Scroll only after the rendered message history is
  // ready. Manual refreshes and incoming messages honor
  // the user's current near-bottom preference.
  useEffect(() => {
    const element = chatHistoryRef.current;

    if (
      !selectedId ||
      loadingMessages ||
      !element ||
      !shouldAutoScrollRef.current
    ) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      element.scrollTo({
        top: element.scrollHeight,
        behavior: "smooth",
      });
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [loadingMessages, messages, selectedId]);

  // Do not update the preference while the history is
  // temporarily replaced by its loading state.
  function handleHistoryScroll() {
    const element = chatHistoryRef.current;

    if (!element || loadingMessages) return;

    const distanceFromBottom =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    shouldAutoScrollRef.current =
      distanceFromBottom < 100;
  }

  function handleDraftChange(event) {
    const value = event.target.value;

    draftValueRef.current = value;
    setDraft(value);
    socketTypingControllerRef.current?.update(value);
  }


  // ----------------------------------
  // Load accepted conversations
  // ----------------------------------

  useEffect(() => {
    let active = true;

    async function loadConversations() {
      setLoadingConversations(true);

      try {
        const response =
          await chatApi.getConversations(token);

        const results =
          parseConversations(response);

        if (!active) return;

        setConversations(results);

        setSelectedId((previous) => {
          const stillExists = results.some(
            (item) =>
              item.requestId === previous
          );

          if (stillExists) return previous;

          return results[0]?.requestId || "";
        });

        setError("");
      } catch (err) {
        if (!active) return;

        setError(
          err.message ||
          "Unable to load conversations."
        );
      } finally {
        if (active) {
          setLoadingConversations(false);
        }
      }
    }

    loadConversations();

    return () => {
      active = false;
    };
  }, [token, listRefresh]);

  // ----------------------------------
  // Load messages
  // ----------------------------------

  useEffect(() => {
    let active = true;

    async function loadMessages() {
      if (!selectedId) {
        setMessages([]);
        setLoadingMessages(false);
        return;
      }

      setLoadingMessages(true);
      setMessageError("");

      try {
        const response =
          await chatApi.getMessages(
            selectedId,
            token
          );

        const results = parseMessages(response);

        if (!active) return;

        setMessages((current) =>
          mergeLoadedMessages(current, results)
        );
      } catch (err) {
        if (!active) return;

        setMessageError(
          err.message ||
          "Unable to retrieve messages."
        );
      } finally {
        if (active) {
          setLoadingMessages(false);
        }
      }
    }

    loadMessages();

    return () => {
      active = false;
    };
  }, [selectedId, token, historyRefresh]);

  // Confirm delivery only after incoming messages have
  // arrived through a successful history response.
  useEffect(() => {
    if (!selectedId || !userId || messages.length === 0) {
      return;
    }

    const pending = deliveryPendingRef.current;
    const messageIds = messages
      .filter(
        (message) =>
          String(message.senderId) !== String(userId) &&
          getMessageStatus(message) === "sent" &&
          !pending.has(`${selectedId}:${message.id}`)
      )
      .slice(0, 50)
      .map((message) => message.id);

    if (messageIds.length === 0) return;

    let active = true;
    const keys = messageIds.map(
      (messageId) => `${selectedId}:${messageId}`
    );
    keys.forEach((key) => pending.add(key));

    chatApi
      .updateReceipts(
        selectedId,
        messageIds,
        "delivered",
        token
      )
      .then((response) => {
        if (!active || !Array.isArray(response?.receipts)) {
          return;
        }

        setMessages((current) =>
          applyReceiptUpdates(current, response.receipts)
        );
      })
      .catch(() => {
        // A later refresh or reconnect safely retries.
      })
      .finally(() => {
        keys.forEach((key) => pending.delete(key));
      });

    return () => {
      active = false;
    };
  }, [messages, selectedId, token, userId]);

  // A read receipt requires an incoming message element to
  // be visibly intersecting while this browser tab is active.
  useEffect(() => {
    const historyElement = chatHistoryRef.current;

    if (
      !selectedId ||
      !userId ||
      loadingMessages ||
      !historyElement ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }

    let active = true;
    let batchTimer = null;
    const visibleIds = new Set();
    const queuedIds = new Set();
    const pending = readPendingRef.current;

    function pageIsActive() {
      return (
        document.visibilityState === "visible" &&
        document.hasFocus()
      );
    }

    async function flushReadReceipts() {
      batchTimer = null;

      if (!active || !pageIsActive()) return;

      const messageIds = [...queuedIds].slice(0, 50);
      messageIds.forEach((id) => queuedIds.delete(id));

      if (messageIds.length === 0) return;

      const keys = messageIds.map(
        (messageId) => `${selectedId}:${messageId}`
      );
      keys.forEach((key) => pending.add(key));

      try {
        const response = await chatApi.updateReceipts(
          selectedId,
          messageIds,
          "read",
          token
        );

        if (
          active &&
          Array.isArray(response?.receipts)
        ) {
          setMessages((current) =>
            applyReceiptUpdates(
              current,
              response.receipts
            )
          );
        }
      } catch {
        // Visibility changes or later synchronization retry.
      } finally {
        keys.forEach((key) => pending.delete(key));
      }
    }

    function scheduleVisibleReads() {
      if (!active || !pageIsActive()) return;

      for (const messageId of visibleIds) {
        const key = `${selectedId}:${messageId}`;
        if (!pending.has(key)) queuedIds.add(messageId);
      }

      if (queuedIds.size > 0 && !batchTimer) {
        batchTimer = window.setTimeout(
          flushReadReceipts,
          100
        );
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const messageId =
            entry.target.dataset.messageId;
          const sufficientlyVisible =
            entry.isIntersecting &&
            entry.intersectionRect.height >=
              Math.min(
                24,
                entry.boundingClientRect.height
              );

          if (sufficientlyVisible) {
            visibleIds.add(messageId);
          } else {
            visibleIds.delete(messageId);
            queuedIds.delete(messageId);
          }
        }

        scheduleVisibleReads();
      },
      {
        root: historyElement,
        threshold: 0,
      }
    );

    const unreadIncomingIds = new Set(
      messages
        .filter(
          (message) =>
            String(message.senderId) !== String(userId) &&
            getMessageStatus(message) !== "read"
        )
        .map((message) => message.id)
    );

    historyElement
      .querySelectorAll("[data-message-id]")
      .forEach((element) => {
        if (
          unreadIncomingIds.has(element.dataset.messageId)
        ) {
          observer.observe(element);
        }
      });

    document.addEventListener(
      "visibilitychange",
      scheduleVisibleReads
    );
    window.addEventListener("focus", scheduleVisibleReads);

    return () => {
      active = false;
      observer.disconnect();
      document.removeEventListener(
        "visibilitychange",
        scheduleVisibleReads
      );
      window.removeEventListener(
        "focus",
        scheduleVisibleReads
      );

      if (batchTimer) {
        window.clearTimeout(batchTimer);
      }
    };
  }, [loadingMessages, messages, selectedId, token, userId]);

  // ----------------------------------
  // Refresh
  // ----------------------------------

  function refreshChat() {
    if (sending) return;

    setListRefresh((current) => current + 1);
    setHistoryRefresh((current) => current + 1);
  }

  // ----------------------------------
  // Send message
  // ----------------------------------

  async function handleSend(event) {
    event.preventDefault();

    const content = draft.trim();

    if (!content || !selectedId || sending) {
      return;
    }

    if (content.length > 2000) {
      setMessageError(
        "Message cannot exceed 2000 characters."
      );
      return;
    }

    // Stop immediately when the user submits instead of
    // waiting for the inactivity timeout.
    socketTypingControllerRef.current?.stop();

    setSending(true);
    setMessageError("");

    try {
      const response =
        await chatApi.sendMessage(
          selectedId,
          content,
          token
        );

      if (!response?.success) {
        throw new Error(
          response?.message ||
          "Message could not be sent."
        );
      }

      setDraft("");
      draftValueRef.current = "";

      // A successful self-send should always reveal the
      // newly persisted message.
      shouldAutoScrollRef.current = true;

      // Reload from MongoDB through API.
      setHistoryRefresh(
        (current) => current + 1
      );

      // Refresh latest-message previews.
      setListRefresh(
        (current) => current + 1
      );
    } catch (err) {
      setMessageError(
        err.message ||
        "Unable to send message."
      );
    } finally {
      setSending(false);
    }
  }

  // ----------------------------------
  // UI
  // ----------------------------------

  // ==========================================
  // REAL-TIME SOCKET.IO MESSAGING
  // ==========================================

  useEffect(() => {
    if (!token || !selectedId) {
      return;
    }

    let active = true;

    const socket = io(SOCKET_URL, {
      auth: {
        token,
      },
      autoConnect: false,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    let joinedRequestId = "";
    let localTyping = false;
    let typingHeartbeat = null;
    let typingInactivityTimeout = null;

    function clearLocalTypingTimers() {
      if (typingHeartbeat) {
        window.clearInterval(typingHeartbeat);
        typingHeartbeat = null;
      }

      if (typingInactivityTimeout) {
        window.clearTimeout(typingInactivityTimeout);
        typingInactivityTimeout = null;
      }
    }

    function emitTypingStart() {
      if (
        !active ||
        !socket.connected ||
        joinedRequestId !== selectedId
      ) {
        return;
      }

      socket.emit("chat:typing:start", {
        requestId: selectedId,
      });
    }

    function stopLocalTyping(notifyServer = true) {
      clearLocalTypingTimers();

      if (
        localTyping &&
        notifyServer &&
        socket.connected &&
        joinedRequestId
      ) {
        socket.emit("chat:typing:stop", {
          requestId: joinedRequestId,
        });
      }

      localTyping = false;
    }

    function updateLocalTyping(value) {
      if (!value.trim()) {
        stopLocalTyping();
        return;
      }

      if (
        !socket.connected ||
        joinedRequestId !== selectedId
      ) {
        return;
      }

      if (!localTyping) {
        localTyping = true;
        emitTypingStart();

        // Heartbeats keep the server-side inactivity
        // timeout alive without emitting per keystroke.
        typingHeartbeat = window.setInterval(
          emitTypingStart,
          1000
        );
      }

      if (typingInactivityTimeout) {
        window.clearTimeout(typingInactivityTimeout);
      }

      typingInactivityTimeout = window.setTimeout(
        () => stopLocalTyping(),
        2000
      );
    }

    const typingController = {
      update: updateLocalTyping,
      stop: stopLocalTyping,
    };

    socketTypingControllerRef.current =
      typingController;

    // Refresh persisted messages using REST API.
    function refreshConversation() {
      setHistoryRefresh((previous) => previous + 1);
      setListRefresh((previous) => previous + 1);
    }

    // Called after every successful connection,
    // including reconnections.
    function handleConnect() {
      setRealtime({
        requestId: selectedId,
        status: "joining",
      });

      socket.timeout(8000).emit(
        "chat:join",
        {
          requestId: selectedId,
        },
        (error, response) => {
          if (!active) return;

          if (error || !response?.success) {
            setRealtime({
              requestId: selectedId,
              status: "error",
            });
            return;
          }

          setRealtime({
            requestId: selectedId,
            status: "live",
          });

          joinedRequestId = selectedId;

          // Resume only when unsent text still exists.
          updateLocalTyping(draftValueRef.current);

          // Recover messages received while offline.
          refreshConversation();
        }
      );
    }

    // A message was saved in MongoDB.
    function handleChatUpdated(event) {
      if (
        !active ||
        event?.requestId !== selectedId
      ) {
        return;
      }

      refreshConversation();
    }

    function handleRemoteTyping(event) {
      if (
        !active ||
        event?.requestId !== selectedId ||
        String(event?.userId) === String(userId)
      ) {
        return;
      }

      if (remoteTypingTimeoutRef.current) {
        window.clearTimeout(
          remoteTypingTimeoutRef.current
        );
        remoteTypingTimeoutRef.current = null;
      }

      if (!event?.isTyping) {
        setRemoteTyping(null);
        return;
      }

      setRemoteTyping({
        requestId: selectedId,
        userId: event.userId,
      });

      // Client-side safety net if a stop event is lost.
      remoteTypingTimeoutRef.current =
        window.setTimeout(() => {
          setRemoteTyping(null);
          remoteTypingTimeoutRef.current = null;
        }, 3500);
    }

    function handleReceiptUpdated(event) {
      if (
        !active ||
        event?.requestId !== selectedId ||
        !Array.isArray(event?.messageIds) ||
        !["delivered", "read"].includes(
          event?.status
        )
      ) {
        return;
      }

      const timestamp = event.timestamp || null;
      const receipts = event.messageIds.map(
        (messageId) => ({
          messageId,
          status: event.status,
          deliveredAt: timestamp,
          readAt:
            event.status === "read"
              ? timestamp
              : null,
        })
      );

      setMessages((current) =>
        applyReceiptUpdates(current, receipts)
      );
    }

    function handleDisconnect() {
      if (!active) return;

      joinedRequestId = "";
      stopLocalTyping(false);
      setRemoteTyping(null);

      setRealtime({
        requestId: selectedId,
        status: "disconnected",
      });
    }

    function handleConnectError() {
      if (!active) return;

      setRealtime({
        requestId: selectedId,
        status: "error",
      });
    }

    // Register event listeners.
    socket.on("connect", handleConnect);

    socket.on(
      "chat:updated",
      handleChatUpdated
    );

    socket.on(
      "chat:typing",
      handleRemoteTyping
    );

    socket.on(
      "chat:receipt:updated",
      handleReceiptUpdated
    );

    socket.on(
      "disconnect",
      handleDisconnect
    );

    socket.on(
      "connect_error",
      handleConnectError
    );

    // Start the authenticated connection.
    socket.connect();

    // Clean up when switching conversations,
    // signing out, or leaving Messages.
    return () => {
      active = false;

      stopLocalTyping();

      if (remoteTypingTimeoutRef.current) {
        window.clearTimeout(
          remoteTypingTimeoutRef.current
        );
        remoteTypingTimeoutRef.current = null;
      }

      if (
        socketTypingControllerRef.current ===
        typingController
      ) {
        socketTypingControllerRef.current = null;
      }

      socket.off("connect", handleConnect);
      socket.off(
        "chat:updated",
        handleChatUpdated
      );
      socket.off(
        "chat:typing",
        handleRemoteTyping
      );
      socket.off(
        "chat:receipt:updated",
        handleReceiptUpdated
      );
      socket.off(
        "disconnect",
        handleDisconnect
      );
      socket.off(
        "connect_error",
        handleConnectError
      );

      // Disconnecting automatically leaves rooms.
      socket.disconnect();
    };
  }, [token, selectedId, userId]);


  return (
    <div className="space-y-7">

      {/* Page heading */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-red-400">
            Accepted trips
          </p>

          <h2 className="mt-2 text-3xl font-black sm:text-4xl">
            Messages
          </h2>

<p
  role="status"
  className="mt-3 text-sm font-medium"
>
  {!selectedId ? (
    <span className="text-slate-400">
      Select a conversation
    </span>
  ) : realtime.requestId !== selectedId ||
    realtime.status === "connecting" ||
    realtime.status === "joining" ? (
    <span className="text-amber-300">
      ● Connecting to private chat...
    </span>
  ) : realtime.status === "live" ? (
    <span className="text-emerald-400">
      ● Live chat connected
    </span>
  ) : (
    <span className="text-amber-300">
      ● Offline or connection unavailable
    </span>
  )}
</p>


          <p className="mt-3 text-slate-400">
            Chat privately with your accepted
            MetroSangam travel partners.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshChat}
          disabled={sending}
          className="self-start rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
        >
          Refresh messages
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {loadingConversations ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-8 text-slate-400">
          Loading conversations...
        </div>
      ) : conversations.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-slate-900 p-8">
          <h3 className="text-xl font-bold">
            No accepted conversations yet
          </h3>

          <p className="mt-3 text-sm leading-7 text-slate-400">
            Messages become available after a
            trip owner accepts a join request.
          </p>

          <button
            type="button"
            onClick={onOpenRequests}
            className="mt-6 rounded-xl bg-red-600 px-5 py-3 font-bold transition hover:bg-red-500"
          >
            View Trip Requests
          </button>
        </div>
      ) : (
        <div className="grid min-h-[560px] overflow-hidden rounded-2xl border border-white/10 bg-slate-900 md:grid-cols-[280px_minmax(0,1fr)]">

          {/* Conversation Sidebar */}

          <aside className="border-b border-white/10 md:border-b-0 md:border-r">

            <div className="border-b border-white/10 p-5">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                Your Conversations
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {conversations.length} on this page
              </p>
            </div>

            <div className="max-h-72 overflow-y-auto md:max-h-[580px]">
              {conversations.map((conversation) => {
                const selected =
                  conversation.requestId ===
                  selectedId;

                const name =
                  conversation.participant?.name ||
                  "MetroSangam Rider";

                return (
                  <button
                    type="button"
                    key={conversation.requestId}
                    onClick={() => {
                      if (sending) return;

                      socketTypingControllerRef.current?.stop();

                      if (remoteTypingTimeoutRef.current) {
                        window.clearTimeout(
                          remoteTypingTimeoutRef.current
                        );
                        remoteTypingTimeoutRef.current = null;
                      }

                      setRemoteTyping(null);

                      setSelectedId(
                        conversation.requestId
                      );
                      setDraft("");
                      draftValueRef.current = "";
                    }}
                    disabled={sending}
                    className={`w-full border-b border-white/5 p-5 text-left transition disabled:opacity-60 ${
                      selected
                        ? "border-l-4 border-l-red-500 bg-red-500/10"
                        : "hover:bg-white/5"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 font-bold text-white">
                        {name.charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-bold">
                          {name}
                        </p>

                        <p className="mt-1 truncate text-xs text-slate-400">
                          {conversation.trip?.sourceStation ||
                            "Metro trip"}
                          {" → "}
                          {conversation.trip?.destinationStation ||
                            "Destination"}
                        </p>
                      </div>
                    </div>

                    {conversation.lastMessage && (
                      <p className="mt-3 truncate text-xs text-slate-500">
                        {conversation.lastMessage.sentByMe
                          ? "You: "
                          : ""}
                        {conversation.lastMessage.content}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Selected Conversation */}

          <section className="flex min-h-[560px] min-w-0 flex-col">

            {/* Chat Header */}

            <div className="border-b border-white/10 p-5">
              <h3 className="text-lg font-bold">
                {selectedConversation?.participant?.name ||
                  "MetroSangam Rider"}
              </h3>

              {remoteTyping?.requestId === selectedId && (
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-1 text-xs font-semibold text-emerald-400"
                >
                  <span
                    aria-hidden="true"
                    className="mr-1 inline-block animate-pulse motion-reduce:animate-none"
                  >
                    ●
                  </span>
                  typing...
                </p>
              )}

              <p className="mt-1 text-xs text-slate-400">
                {selectedConversation?.trip?.sourceStation ||
                  "Metro"}
                {" → "}
                {selectedConversation?.trip?.destinationStation ||
                  "Journey"}
              </p>

              {selectedConversation?.trip?.departureAt && (
                <p className="mt-1 text-xs text-slate-500">
                  Departure:{" "}
                  {formatDate(
                    selectedConversation.trip.departureAt
                  )}
                </p>
              )}
            </div>

            {/* Chat History */}


<div
  ref={chatHistoryRef}
  onScroll={handleHistoryScroll}
  aria-label="Conversation history"
  className="flex max-h-[470px] min-h-[300px] flex-1 flex-col gap-4 overflow-y-auto p-5"
>

              {loadingMessages ? (
                <p className="text-sm text-slate-400">
                  Loading messages...
                </p>
              ) : messages.length === 0 ? (
                <div className="flex flex-1 items-center justify-center text-center">
                  <p className="max-w-xs text-sm leading-7 text-slate-400">
                    No messages yet.
                    <br />
                    Send your first message to your
                    travel partner.
                  </p>
                </div>
              ) : (
                messages.map((message) => {
                  const sentByMe =
                    Boolean(userId) &&
                    String(message.senderId) ===
                      String(userId);
                  const receiptStatus =
                    getMessageStatus(message);
                  const receiptLabel =
                    receiptStatus === "read"
                      ? "Read"
                      : receiptStatus === "delivered"
                        ? "Delivered"
                        : "Sent";

                  return (
                    <div
                      key={message.id}
                      data-message-id={message.id}
                      data-incoming={
                        sentByMe ? undefined : "true"
                      }
                      className={`flex ${
                        sentByMe
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                          sentByMe
                            ? "rounded-br-sm bg-red-600 text-white"
                            : "rounded-bl-sm bg-slate-800 text-slate-100"
                        }`}
                      >
                        <p className="whitespace-pre-wrap break-words text-sm leading-6">
                          {message.content}
                        </p>

                        <div
                          className={`mt-2 text-right text-xs ${
                            sentByMe
                              ? "text-red-100/70"
                              : "text-slate-500"
                          }`}
                        >
                          <span>
                            {formatTime(
                              message.createdAt
                            )}
                          </span>

                          {sentByMe && (
                            <span
                              role="img"
                              aria-label={receiptLabel}
                              title={receiptLabel}
                              className={`ml-1 font-bold tracking-[-0.15em] ${
                                receiptStatus === "read"
                                  ? "text-sky-200"
                                  : ""
                              }`}
                            >
                              <span aria-hidden="true">
                                {receiptStatus === "sent"
                                  ? "✓"
                                  : "✓✓"}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Message composer */}

            <div className="border-t border-white/10 p-4">

              {messageError && (
                <p
                  role="alert"
                  className="mb-3 text-sm text-red-400"
                >
                  {messageError}
                </p>
              )}

              <form
                onSubmit={handleSend}
                className="flex items-end gap-3"
              >
                <label
                  htmlFor="chat-message"
                  className="sr-only"
                >
                  Your message
                </label>

                <textarea
                  id="chat-message"
                  value={draft}
                  onChange={handleDraftChange}
                  maxLength={2000}
                  rows={2}
                  placeholder="Write a message..."
                  className="min-w-0 flex-1 resize-none rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500 focus:border-red-500"
                />

                <button
                  type="submit"
                  disabled={
                    sending ||
                    !draft.trim() ||
                    !selectedId
                  }
                  className="rounded-xl bg-red-600 px-5 py-3 font-bold transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>

              <p className="mt-2 text-right text-xs text-slate-500">
                {draft.length}/2000
              </p>

            </div>
          </section>
        </div>
      )}
    </div>
  );
}
