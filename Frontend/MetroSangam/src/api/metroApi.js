
const LOCAL_API_BASE_URL = "http://127.0.0.1:8080/api";
const PRODUCTION_API_BASE_URL = "https://metrosangam-backend.onrender.com/api";
const isLocalBrowser =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (isLocalBrowser ? LOCAL_API_BASE_URL : PRODUCTION_API_BASE_URL)
).replace(/\/$/, "");

export const API_ORIGIN = API_BASE_URL.replace(/\/api$/, "");

export async function apiRequest(
  endpoint,
  {
    method = "GET",
    body,
    token,
    signal,
  } = {}
) {
  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL}${
    endpoint.startsWith("/") ? endpoint : `/${endpoint}`
  }`;

  let response;

  try {
    response = await fetch(url, {
      method,
      headers,
      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,
      signal,
    });
  } catch {
    throw new Error(
      "Unable to connect to MetroSangam backend"
    );
  }

  const responseText = await response.text();

  let data;

  try {
    data = responseText
      ? JSON.parse(responseText)
      : null;
  } catch {
    throw new Error("Invalid server response");
  }

  if (!response.ok) {
    throw new Error(
      data?.message ||
      `Request failed with HTTP ${response.status}`
    );
  }

  return data;
}

// -------- Backend Health --------

export const healthApi = {
  check: () => apiRequest("/health"),
};

// -------- Authentication --------

export const authApi = {
  register: (userData) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: userData,
    }),

  login: (credentials) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: credentials,
    }),

  getMe: (token) =>
    apiRequest("/auth/me", { token }),
};

// -------- Metro Routes --------

export const metroApi = {
  getStations: () =>
    apiRequest("/metro/stations"),

  getRoute: (source, destination) => {
    const query = new URLSearchParams({
      source,
      destination,
    });

    return apiRequest(`/metro/route?${query}`);
  },
};

// -------- Trip Management --------

export const tripApi = {
  getMyTrips: (token) =>
    apiRequest("/trips", { token }),

  createTrip: (tripData, token) =>
    apiRequest("/trips", {
      method: "POST",
      body: tripData,
      token,
    }),

  getMatches: (tripId, token) =>
    apiRequest(
      `/trips/${encodeURIComponent(tripId)}/matches`,
      { token }
    ),
};

// -------- Join Requests --------


export const requestApi = {
  send: (requestData, token) =>
    apiRequest("/trip-requests", {
      method: "POST",
      body: requestData,
      token,
    }),

  getIncoming: (token, page = 1) =>
    apiRequest(
      `/trip-requests/incoming?page=${page}&limit=10`,
      { token }
    ),

  getSent: (token, page = 1) =>
    apiRequest(
      `/trip-requests/sent?page=${page}&limit=10`,
      { token }
    ),

  accept: (requestId, token) =>
    apiRequest(
      `/trip-requests/${encodeURIComponent(requestId)}/accept`,
      {
        method: "PATCH",
        token,
      }
    ),

  decline: (requestId, token) =>
    apiRequest(
      `/trip-requests/${encodeURIComponent(requestId)}/decline`,
      {
        method: "PATCH",
        token,
      }
    ),

  withdraw: (requestId, token) =>
    apiRequest(
      `/trip-requests/${encodeURIComponent(requestId)}/withdraw`,
      {
        method: "PATCH",
        token,
      }
    ),
};


// -------- Messages --------


export const chatApi = {
  getConversations: (token) =>
    apiRequest("/chats", { token }),

  getMessages: (requestId, token) =>
    apiRequest(
      `/chats/${encodeURIComponent(requestId)}/messages?page=1&limit=50`,
      { token }
    ),

  sendMessage: (requestId, content, token) =>
    apiRequest(
      `/chats/${encodeURIComponent(requestId)}/messages`,
      {
        method: "POST",
        body: { content },
        token,
      }
    ),

  updateReceipts: (
    requestId,
    messageIds,
    status,
    token
  ) =>
    apiRequest(
      `/chats/${encodeURIComponent(requestId)}/receipts`,
      {
        method: "POST",
        body: { messageIds, status },
        token,
      }
    ),
};

export const aiApi = {
  status: () => apiRequest("/ai/status"),
  listConversations: (token, page = 1) =>
    apiRequest(`/ai/conversations?page=${page}&limit=20`, { token }),
  getConversation: (id, token) =>
    apiRequest(`/ai/conversations/${encodeURIComponent(id)}`, { token }),
  createConversation: (token, title) =>
    apiRequest("/ai/conversations", { method: "POST", body: { title }, token }),
  deleteConversation: (id, token) =>
    apiRequest(`/ai/conversations/${encodeURIComponent(id)}`, { method: "DELETE", token }),
  send: (message, token, conversationId, signal) =>
    apiRequest("/ai/chat", {
      method: "POST",
      body: { message, conversationId },
      token,
      signal,
    }),
};

