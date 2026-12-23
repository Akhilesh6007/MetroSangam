
import { useEffect, useState } from "react";
import {
  authApi,
  tripApi,
} from "../../api/metroApi.js";


import FindBuddy from "../../features/find/FindBuddy.jsx";

import RequestsPage from "../../features/requests/RequestsPage.jsx";


import MessagesPage from "../../features/messages/MessagesPage.jsx";
import AICopilot from "../../features/ai/AICopilot.jsx";




const navigation = [
  { id: "home", label: "Home", icon: "⌂" },
  { id: "find", label: "Find a Buddy", icon: "⌕" },
  { id: "trips", label: "My Trips", icon: "▤" },
  { id: "requests", label: "Requests", icon: "↗" },
  { id: "messages", label: "Messages", icon: "✉" },
  { id: "ai", label: "AI Copilot", icon: "✦" },
  { id: "profile", label: "Profile", icon: "◎" },
];



export default function Dashboard({
  user,
  token,
  initialPage = "home",
  onBack,
  onSignOut,
}) {
  const [page, setPage] = useState(initialPage);
  const [profile, setProfile] = useState(user);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [profileResult, tripsResult] =
          await Promise.all([
            authApi.getMe(token),
            tripApi.getMyTrips(token),
          ]);

        if (!active) return;

        setProfile(profileResult.user ?? user);

        setTrips(
          Array.isArray(tripsResult.trips)
            ? tripsResult.trips
            : []
        );
      } catch (err) {
        if (active) {
          setError(
            err.message || "Unable to load dashboard"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [token, user]);

  const displayName = profile?.name || "Rider";

  return (
    <div className="dashboard-shell min-h-screen bg-slate-950 text-white md:flex">
      {/* Sidebar */}
      <aside className="hidden border-b border-white/10 bg-slate-900/70 md:block md:min-h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-6">
          <div className="flex items-center gap-3">
            <img
              src="/metro-mark.svg"
              alt=""
              className="h-10 w-10"
            />

            <span className="text-xl font-black">
              Metro
              <span className="text-red-500">
                Sangam
              </span>
            </span>
          </div>
        </div>

        <nav
          aria-label="Dashboard navigation"
          className="flex gap-2 overflow-x-auto px-4 pb-4 md:flex-col"
        >
          {navigation.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setPage(item.id)}
              aria-current={
                page === item.id ? "page" : undefined
              }
              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                page === item.id
                  ? "bg-red-600 text-white"
                  : "text-slate-400 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span
                aria-hidden="true"
                className="w-5 text-center text-lg"
              >
                {item.icon}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden px-4 py-6 md:block">
          <button
            type="button"
            onClick={onBack}
            className="w-full rounded-xl border border-white/10 px-4 py-3 text-sm text-slate-300 transition hover:bg-white/10"
          >
            ← Back to website
          </button>
        </div>
      </aside>

      {/* Main dashboard */}
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-red-400">
              MetroSangam Dashboard
            </p>

            <h1 className="mt-1 text-lg font-bold sm:text-xl">
              Welcome, {displayName}
            </h1>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-white/10 px-3 py-2 text-xs text-slate-300 md:hidden"
            >
              Website
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="rounded-xl border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-300 transition hover:bg-red-500/10"
            >
              Sign out
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-4 pb-28 pt-6 sm:px-8 sm:py-8 md:pb-8">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          {page === "home" && (
            <>
              <div>
                <p className="text-sm font-bold uppercase tracking-widest text-red-400">
                  Your journey hub
                </p>

                <h2 className="mt-2 text-3xl font-black sm:text-4xl">
                  Travel better, together.
                </h2>

                <p className="mt-3 text-slate-400">
                  Manage your metro journeys and
                  discover travel partners.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
                  <p className="text-sm text-slate-400">
                    Trips returned by API
                  </p>
                  <p className="mt-3 text-3xl font-black">
                    {loading ? "..." : trips.length}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
                  <p className="text-sm text-slate-400">
                    Account status
                  </p>
                  <p className="mt-3 text-lg font-bold capitalize">
                    {profile?.verificationStatus ||
                      "Not specified"}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-slate-900 p-6">
                  <p className="text-sm text-slate-400">
                    Backend data
                  </p>
                  <p className="mt-3 text-lg font-bold">
                    {loading
                      ? "Loading..."
                      : error
                        ? "Unavailable"
                        : "Connected"}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-4 text-xl font-bold">
                  Quick access
                </h3>

                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      title: "Find a Buddy",
                      description:
                        "Find commuters on compatible routes.",
                      page: "find",
                    },
                    {
                      title: "My Trips",
                      description:
                        "View your existing metro journeys.",
                      page: "trips",
                    },
                    {
                      title: "Messages",
                      description:
                        "Open your accepted conversations.",
                      page: "messages",
                    },
                  ].map((item) => (
                    <button
                      type="button"
                      key={item.page}
                      onClick={() => setPage(item.page)}
                      className="rounded-2xl border border-white/10 bg-slate-900 p-6 text-left transition hover:border-red-500/50 hover:bg-slate-800"
                    >
                      <h4 className="font-bold">
                        {item.title} →
                      </h4>
                      <p className="mt-2 text-sm text-slate-400">
                        {item.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}


{page === "find" && (
  <FindBuddy
    trips={trips}
    token={token}
    loadingTrips={loading}
    onTripCreated={(trip) => {
      setTrips((previous) => [
        trip,
        ...previous,
      ]);
    }}
  />
)}


            {/* Trip Requests Page */}
            {page === "requests" && (
                <RequestsPage token={token} />
            )}



                    {/* Messages Page */}
                    {page === "messages" && (
                    <MessagesPage
                        token={token}
                        userId={
                        profile?._id ??
                        profile?.id ??
                        user?._id ??
                        user?.id
                    }                   
                        onOpenRequests={() => setPage("requests")}
                    />
                    )}

          {page === "ai" && <AICopilot token={token} />}




          {page === "trips" && (
            <section>
              <h2 className="text-3xl font-black">
                My Trips
              </h2>

              <p className="mt-2 text-slate-400">
                Your journeys returned by MetroSangam.
              </p>

              {loading ? (
                <p className="mt-8 text-slate-400">
                  Loading trips...
                </p>
              ) : trips.length === 0 ? (
                <div className="mt-8 rounded-2xl border border-white/10 bg-slate-900 p-8 text-slate-400">
                  No trips were returned.
                </div>
              ) : (
                <div className="mt-8 space-y-4">
                  {trips.map((trip) => (
                    <article
                      key={trip._id}
                      className="rounded-2xl border border-white/10 bg-slate-900 p-6"
                    >
                      <p className="text-lg font-bold">
                        {trip.sourceStation} →
                        {" "}
                        {trip.destinationStation}
                      </p>

                      <p className="mt-2 text-sm text-slate-400">
                        {trip.departureAt
                          ? new Date(
                              trip.departureAt
                            ).toLocaleString("en-IN")
                          : "No departure time"}
                      </p>

                      <span className="mt-4 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold capitalize text-slate-200">
                        {trip.status}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {page === "profile" && (
            <section>
              <h2 className="text-3xl font-black">
                My Profile
              </h2>

              <div className="mt-8 max-w-2xl rounded-2xl border border-white/10 bg-slate-900 p-6">
                <div className="mb-6 flex items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-2xl font-black">
                    {displayName.charAt(0).toUpperCase()}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold">
                      {displayName}
                    </h3>

                    <p className="text-sm text-slate-400">
                      MetroSangam Rider
                    </p>
                  </div>
                </div>

                <div className="space-y-4 border-t border-white/10 pt-5">
                  <div>
                    <p className="text-xs text-slate-500">
                      Email
                    </p>
                    <p className="mt-1 break-all">
                      {profile?.email || "Not available"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Verification status
                    </p>
                    <p className="mt-1 capitalize">
                      {profile?.verificationStatus ||
                        "Not specified"}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      <nav className="mobile-dashboard-nav md:hidden" aria-label="Mobile dashboard navigation">
        {[navigation[0], navigation[1], navigation[5], navigation[2]].map((item) => (
          <button type="button" key={item.id} onClick={() => { setPage(item.id); setMoreOpen(false); }} aria-current={page === item.id ? "page" : undefined} className={page === item.id ? "active" : ""}>
            <span aria-hidden="true">{item.icon}</span><small>{item.id === "find" ? "Buddy" : item.label.replace("My ", "")}</small>
          </button>
        ))}
        <button type="button" className={moreOpen || ["requests", "messages", "profile"].includes(page) ? "active" : ""} aria-expanded={moreOpen} onClick={() => setMoreOpen((value) => !value)}><span aria-hidden="true">•••</span><small>More</small></button>
      </nav>
      {moreOpen && <div className="mobile-more-menu md:hidden" role="menu"><p>More MetroSangam</p>{navigation.filter((item) => ["requests", "messages", "profile"].includes(item.id)).map((item) => <button type="button" role="menuitem" key={item.id} onClick={() => { setPage(item.id); setMoreOpen(false); }}><span aria-hidden="true">{item.icon}</span>{item.label}</button>)}<button type="button" role="menuitem" onClick={onSignOut}><span aria-hidden="true">↪</span>Sign out</button><button type="button" role="menuitem" onClick={() => { setMoreOpen(false); onBack(); }}><span aria-hidden="true">←</span>Back to website</button></div>}
    </div>
  );
}
