
import { useEffect, useState } from "react";
import { requestApi } from "../../api/metroApi.js";

function getRequests(response) {
  const requests =
    response?.requests ?? response?.data?.requests;

  if (!Array.isArray(requests)) {
    throw new Error(
      "Unexpected requests API response. Check the Network tab."
    );
  }

  return requests;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function statusClass(status) {
  switch (status) {
    case "accepted":
      return "bg-emerald-500/10 text-emerald-300";

    case "pending":
      return "bg-amber-500/10 text-amber-300";

    case "declined":
      return "bg-red-500/10 text-red-300";

    case "withdrawn":
      return "bg-slate-500/20 text-slate-300";

    default:
      return "bg-white/10 text-slate-300";
  }
}

function RequestCard({
  request,
  direction,
  busy,
  onAction,
}) {
  const requestId = request._id ?? request.id;

  const trip =
    request.trip ??
    request.targetTrip ??
    (typeof request.tripId === "object"
      ? request.tripId
      : null);

  const requesterName =
    request.requester?.name ??
    request.requesterName ??
    "MetroSangam rider";

  const recipientName =
    request.recipient?.name ??
    request.recipientName ??
    "Trip owner";

  const participantName =
    direction === "incoming"
      ? requesterName
      : recipientName;

  const status = request.status ?? "unknown";

  const source = trip?.sourceStation;
  const destination = trip?.destinationStation;

  return (
    <article className="rounded-2xl border border-white/10 bg-slate-900 p-5 transition hover:border-red-500/30 sm:p-6">

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">

        <div className="min-w-0 space-y-3">

          <div className="flex flex-wrap items-center gap-3">

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusClass(status)}`}
            >
              {status}
            </span>

            <span className="text-xs text-slate-500">
              {formatDate(request.createdAt)}
            </span>

          </div>

          <h3 className="text-lg font-bold text-white">
            {source && destination
              ? `${source} → ${destination}`
              : "Metro trip request"}
          </h3>

          <p className="text-sm text-slate-300">
            {direction === "incoming"
              ? `Request from ${participantName}`
              : `Request sent to ${participantName}`}
          </p>

          {trip?.departureAt && (
            <p className="text-sm text-slate-400">
              Departure: {formatDate(trip.departureAt)}
            </p>
          )}

          {status === "accepted" && (
            <p className="text-xs text-emerald-300">
              Request accepted. Messaging is available
              to accepted participants.
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap gap-3">

          {direction === "incoming" &&
            status === "pending" && (
              <>
                <button
                  type="button"
                  disabled={!requestId || busy}
                  onClick={() =>
                    onAction("accept", requestId)
                  }
                  className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                >
                  Accept
                </button>

                <button
                  type="button"
                  disabled={!requestId || busy}
                  onClick={() =>
                    onAction("decline", requestId)
                  }
                  className="rounded-xl border border-red-500/40 px-5 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
                >
                  Decline
                </button>
              </>
            )}

          {direction === "sent" &&
            status === "pending" && (
              <button
                type="button"
                disabled={!requestId || busy}
                onClick={() =>
                  onAction("withdraw", requestId)
                }
                className="rounded-xl border border-red-500/40 px-5 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/10 disabled:opacity-50"
              >
                Withdraw
              </button>
            )}

        </div>
      </div>
    </article>
  );
}

export default function RequestsPage({ token }) {
  const [incoming, setIncoming] = useState([]);
  const [sent, setSent] = useState([]);

  const [incomingPage, setIncomingPage] =
    useState(1);

  const [sentPage, setSentPage] = useState(1);

  const [refreshKey, setRefreshKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      try {
        const [incomingResponse, sentResponse] =
          await Promise.all([
            requestApi.getIncoming(
              token,
              incomingPage
            ),
            requestApi.getSent(
              token,
              sentPage
            ),
          ]);

        const incomingList = getRequests(
          incomingResponse
        );

        const sentList = getRequests(
          sentResponse
        );

        if (!active) return;

        setIncoming(incomingList);
        setSent(sentList);
        setError("");
      } catch (err) {
        if (!active) return;

        setError(
          err.message || "Failed to load requests."
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRequests();

    return () => {
      active = false;
    };
  }, [token, incomingPage, sentPage, refreshKey]);

  function reloadRequests() {
    setLoading(true);
    setNotice("");
    setRefreshKey((current) => current + 1);
  }

  async function handleAction(action, requestId) {
    if (!requestId || busy) return;

    if (
      (action === "decline" ||
        action === "withdraw") &&
      !window.confirm(
        `Are you sure you want to ${action} this request?`
      )
    ) {
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      if (action === "accept") {
        await requestApi.accept(
          requestId,
          token
        );
      } else if (action === "decline") {
        await requestApi.decline(
          requestId,
          token
        );
      } else if (action === "withdraw") {
        await requestApi.withdraw(
          requestId,
          token
        );
      } else {
        throw new Error("Unknown request action");
      }

      setNotice(
        `Request ${action === "accept"
          ? "accepted"
          : action === "decline"
            ? "declined"
            : "withdrawn"} successfully.`
      );

      setLoading(true);

      setRefreshKey(
        (current) => current + 1
      );
    } catch (err) {
      setError(
        err.message ||
          "Unable to update the request."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">

      {/* Heading */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-red-400">
            Trip activity
          </p>

          <h2 className="mt-2 text-3xl font-black sm:text-4xl">
            Trip Requests
          </h2>

          <p className="mt-3 text-slate-400">
            Manage incoming and outgoing
            requests from your metro buddies.
          </p>
        </div>

        <button
          type="button"
          onClick={reloadRequests}
          disabled={loading || busy}
          className="self-start rounded-xl border border-white/20 px-5 py-3 text-sm font-bold transition hover:bg-white/10 disabled:opacity-50"
        >
          Refresh requests
        </button>
      </div>

      {/* Feedback */}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200"
        >
          {notice}
        </div>
      )}

      {loading ? (
        <p
          role="status"
          className="text-sm text-slate-400"
        >
          Loading trip requests...
        </p>
      ) : (
        <>
          {/* Incoming Requests */}

          <section className="space-y-4">

            <h3 className="text-2xl font-black">
              Requests for Your Trips
            </h3>

            {incoming.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-slate-900 p-6 text-sm text-slate-400">
                No incoming requests on this page.
              </div>
            ) : (
              incoming.map((request) => (
                <RequestCard
                  key={request._id ?? request.id}
                  request={request}
                  direction="incoming"
                  busy={busy}
                  onAction={handleAction}
                />
              ))
            )}

            <div className="flex items-center gap-4 pt-2">

              <button
                type="button"
                disabled={incomingPage === 1}
                onClick={() => {
                  setLoading(true);
                  setIncomingPage((p) => p - 1);
                }}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-xs text-slate-400">
                Page {incomingPage}
              </span>

              <button
                type="button"
                disabled={incoming.length < 10}
                onClick={() => {
                  setLoading(true);
                  setIncomingPage((p) => p + 1);
                }}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </section>

          {/* Sent Requests */}

          <section className="space-y-4">

            <h3 className="text-2xl font-black">
              Requests You Sent
            </h3>

            {sent.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-slate-900 p-6 text-sm text-slate-400">
                No sent requests on this page.
              </div>
            ) : (
              sent.map((request) => (
                <RequestCard
                  key={request._id ?? request.id}
                  request={request}
                  direction="sent"
                  busy={busy}
                  onAction={handleAction}
                />
              ))
            )}

            <div className="flex items-center gap-4 pt-2">

              <button
                type="button"
                disabled={sentPage === 1}
                onClick={() => {
                  setLoading(true);
                  setSentPage((p) => p - 1);
                }}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-xs text-slate-400">
                Page {sentPage}
              </span>

              <button
                type="button"
                disabled={sent.length < 10}
                onClick={() => {
                  setLoading(true);
                  setSentPage((p) => p + 1);
                }}
                className="rounded-lg border border-white/10 px-3 py-2 text-xs disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
