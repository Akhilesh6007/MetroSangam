
import { useState } from "react";
import AuthModal from "./components/auth/AuthModal.jsx";

import Dashboard from "./components/dashboard/Dashboard.jsx";
import LandingPage from "./components/LandingPage.jsx";





// Landing page features
const features = [
  {
    icon: "↗",
    title: "Route Planning",
    description:
      "Compare metro routes and make every interchange feel straightforward.",
  },
  {
    icon: "◎",
    title: "Trip Matching",
    description:
      "Coordinate with commuters heading the same way at the same time.",
  },
  {
    icon: "✦",
    title: "Rider Chat",
    description:
      "Keep accepted travel partners aligned with a focused journey chat.",
  },
  {
    icon: "◉",
    title: "Journey management",
    description:
      "Stay informed about requests, trip updates and journey reminders.",
  },
];

// Temporary placeholder for features not yet
// integrated into the frontend.
function announceFutureFeature() {}

function App() {
  // -------------------------------
  // Authentication state
  // -------------------------------


const [showDashboard, setShowDashboard] = useState(false);
const [dashboardPage, setDashboardPage] = useState("home");


  const [authMode, setAuthMode] = useState(null);

  // JWT stays in React memory only.
  const [session, setSession] = useState(null);

  const isAuthenticated = Boolean(session?.token);

  // -------------------------------
  // Authentication handlers
  // -------------------------------

  function openLogin() {
    setAuthMode("login");
  }

  function openRegister() {
    setAuthMode("register");
  }

  function closeAuthModal() {
    setAuthMode(null);
  }

  
function handleAuthenticated({ user, token }) {
  if (!user || !token) return;

  setSession({ user, token });
  setAuthMode(null);
  setDashboardPage("home");
  setShowDashboard(true);
}


  
function handleSignOut() {
  setSession(null);
  setAuthMode(null);
  setShowDashboard(false);
  setDashboardPage("home");
}


  // -------------------------------
  // Feature navigation
  // -------------------------------

  
function handleFindPartners() {
  if (!isAuthenticated) {
    openLogin();
    return;
  }

  setDashboardPage("find");
  setShowDashboard(true);
}


  function handleExploreRoutes() {
    announceFutureFeature(
      "Route exploration"
    );
  }

  function openApp(page = "home") {
    if (!isAuthenticated) {
      openLogin();
      return;
    }
    setDashboardPage(page);
    setShowDashboard(true);
  }

  function scrollTo(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }


if (showDashboard && session?.token) {
  return (
    <Dashboard
      user={session.user}
      token={session.token}
      initialPage={dashboardPage}
      onBack={() => setShowDashboard(false)}
      onSignOut={handleSignOut}
    />
  );
}


  if (!showDashboard) {
    return (
      <LandingPage
        isAuthenticated={isAuthenticated}
        setAuthMode={setAuthMode}
        openApp={openApp}
        scrollTo={scrollTo}
        authMode={authMode}
        onCloseAuth={closeAuthModal}
        onAuthenticated={handleAuthenticated}
      />
    );
  }


  return (
    <div className="min-h-screen overflow-hidden bg-slate-950 text-white">

      {/* ==========================
          NAVIGATION BAR
      ========================== */}

      <header className="relative z-20 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">

        <nav
          className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8 lg:px-10"
          aria-label="Primary navigation"
        >

          {/* Brand Logo */}

          <a
            href="#top"
            className="flex items-center gap-3 font-bold tracking-tight"
            aria-label="MetroSangam home"
          >
            <img
              className="h-10 w-10"
              src="/metro-mark.svg"
              alt=""
            />

            <span className="text-xl">
              Metro
              <span className="text-red-500">
                Sangam
              </span>
            </span>
          </a>

          {/* Desktop Navigation */}

          <div className="hidden items-center gap-8 text-sm text-slate-300 md:flex">

            <a
              href="#features"
              className="transition hover:text-white"
            >
              Features
            </a>

            <button
              type="button"
              className="transition hover:text-white"
              onClick={handleExploreRoutes}
            >
              Routes
            </button>

            {isAuthenticated ? (
              <span className="font-semibold text-emerald-300">
                Hi, {session.user?.name || "Rider"}
              </span>
            ) : (
              <button
                type="button"
                className="transition hover:text-white"
                onClick={openLogin}
              >
                Sign in
              </button>
            )}

          </div>

          {/* Authentication Actions */}

          <div className="flex items-center gap-2">

            {/* Mobile Sign In */}

            {!isAuthenticated && (
              <button
                type="button"
                onClick={openLogin}
                className="rounded-full px-3 py-2 text-xs font-semibold text-slate-200 transition hover:text-white md:hidden"
              >
                Sign in
              </button>
            )}


{isAuthenticated && (
  <button
    type="button"
    onClick={() => {
      setDashboardPage("home");
      setShowDashboard(true);
    }}
    className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
  >
    Dashboard
  </button>
)}


            {/* Authenticated User */}

            {isAuthenticated ? (
              <div className="flex items-center gap-3">

                <span className="hidden text-xs font-semibold text-emerald-300 sm:block md:hidden">
                  Hi, {session.user?.name || "Rider"}
                </span>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-red-500 hover:text-red-400"
                >
                  Sign out
                </button>

              </div>
            ) : (
              <button
                type="button"
                onClick={openRegister}
                className="rounded-full border border-red-500/60 px-4 py-2 text-sm font-semibold text-red-100 transition hover:bg-red-500 hover:text-white"
              >
                Join now
              </button>
            )}

          </div>

        </nav>
      </header>

      {/* ==========================
          MAIN CONTENT
      ========================== */}

      <main id="top">

        {/* ==========================
            HERO SECTION
        ========================== */}

        <section className="relative isolate">

          {/* Background Glow */}

          <div
            className="absolute inset-0 -z-20 bg-[radial-gradient(circle_at_70%_30%,rgba(220,38,38,.22),transparent_30%),radial-gradient(circle_at_15%_70%,rgba(14,165,233,.16),transparent_32%)]"
          />

          {/* Background Grid */}

          <div
            className="absolute inset-0 -z-10 opacity-30 [background-image:linear-gradient(rgba(255,255,255,.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.05)_1px,transparent_1px)] [background-size:52px_52px]"
          />

          <div className="mx-auto grid min-h-[690px] max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:px-10 lg:py-24">

            {/* Left Hero Content */}

            <div>

              {/* Badge */}

              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-4 py-2 text-xs font-semibold uppercase tracking-[.18em] text-sky-200">

                <span className="h-2 w-2 rounded-full bg-sky-400" />

                Built for Delhi commuters

              </div>

              {/* Hero Heading */}

              <h1 className="max-w-3xl text-5xl font-black leading-[1.03] tracking-[-.045em] sm:text-6xl lg:text-7xl">

                Your Metro Journey,{" "}

                <span className="text-red-500">
                  Together
                </span>

              </h1>

              {/* Description */}

              <p className="mt-7 max-w-2xl text-lg leading-8 text-slate-300 sm:text-xl">

                Plan smarter Delhi Metro journeys and connect
                with trusted commuters travelling your way.
                MetroSangam brings routes and people together.

              </p>

              {/* Hero Buttons */}

              <div className="mt-10 flex flex-col gap-4 sm:flex-row">

                <button
                  type="button"
                  onClick={handleExploreRoutes}
                  className="rounded-full bg-red-600 px-7 py-3.5 font-bold shadow-lg shadow-red-950/40 transition hover:bg-red-500"
                >

                  Explore Routes{" "}

                  <span aria-hidden="true">
                    →
                  </span>

                </button>

                <button
                  type="button"
                  onClick={handleFindPartners}
                  className="rounded-full border border-white/20 bg-white/5 px-7 py-3.5 font-bold transition hover:border-white/40 hover:bg-white/10"
                >

                  Find Travel Partners

                </button>

              </div>

              {/* Development Note */}

              <p className="mt-5 text-sm text-slate-500">
                Explore supported routes and manage journeys from your dashboard.
              </p>

            </div>

            {/* ==========================
                JOURNEY PREVIEW
            ========================== */}

            <div
              className="relative mx-auto w-full max-w-lg"
              aria-label="Sample metro journey visualization"
            >

              {/* Background Glow */}

              <div className="absolute -inset-8 rounded-full bg-red-500/10 blur-3xl" />

              <div className="relative rounded-[2rem] border border-white/10 bg-slate-900/80 p-5 shadow-2xl backdrop-blur">

                {/* Preview Header */}

                <div className="flex items-center justify-between border-b border-white/10 pb-4">

                  <div>

                    <p className="text-xs uppercase tracking-[.2em] text-slate-500">
                      Sample journey preview
                    </p>

                    <p className="mt-1 font-bold">
                      Central Delhi connection
                    </p>

                  </div>

                  <span className="rounded-full bg-sky-400/10 px-3 py-1 text-xs font-semibold text-sky-300">
                    Illustration
                  </span>

                </div>

                {/* Metro Stations */}

                <div className="relative mt-7 space-y-8 pl-10">

                  {/* Route Gradient */}

                  <div className="absolute bottom-4 left-[15px] top-4 w-1 rounded-full bg-gradient-to-b from-yellow-400 via-blue-500 to-violet-500" />

                  {[
                    "Samaypur Badli",
                    "Rajiv Chowk",
                    "Kashmere Gate",
                  ].map((station, index) => (

                    <div
                      className="relative"
                      key={station}
                    >

                      <span
                        className={`absolute -left-10 top-1 h-4 w-4 rounded-full border-4 border-slate-900 ${
                          index === 0
                            ? "bg-yellow-400"
                            : index === 1
                              ? "bg-blue-500"
                              : "bg-violet-500"
                        }`}
                      />

                      <p className="font-bold">
                        {station}
                      </p>

                      <p className="mt-1 text-sm text-slate-400">

                        {index === 0
                          ? "Start station"
                          : index === 1
                            ? "Interchange point"
                            : "Destination"}

                      </p>

                    </div>

                  ))}

                </div>

                {/* Sample Journey Statistics */}

                <div className="mt-8 grid grid-cols-3 gap-3 rounded-2xl bg-white/5 p-4 text-center">

                  <div>
                    <p className="text-lg font-black">
                      42m
                    </p>

                    <p className="text-xs text-slate-500">
                      Travel
                    </p>
                  </div>

                  <div className="border-x border-white/10">

                    <p className="text-lg font-black">
                      1
                    </p>

                    <p className="text-xs text-slate-500">
                      Change
                    </p>

                  </div>

                  <div>

                    <p className="text-lg font-black">
                      3
                    </p>

                    <p className="text-xs text-slate-500">
                      Partners
                    </p>

                  </div>

                </div>

                <p className="mt-3 text-center text-xs text-slate-500">
                  Sample data — not live metro information
                </p>

              </div>

            </div>

          </div>

        </section>

        {/* ==========================
            FEATURES SECTION
        ========================== */}

        <section
          id="features"
          className="border-y border-white/10 bg-slate-900/70 py-20 sm:py-24"
        >

          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">

            {/* Section Heading */}

            <div className="max-w-2xl">

              <p className="text-sm font-bold uppercase tracking-[.2em] text-red-400">
                A better way to commute
              </p>

              <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">

                Everything your journey needs,
                in one place

              </h2>

              <p className="mt-4 leading-7 text-slate-400">

                MetroSangam is being built in deliberate
                phases. These connected tools form the
                destination.

              </p>

            </div>

            {/* Feature Cards */}

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

              {features.map((feature) => (

                <article
                  key={feature.title}
                  className="group rounded-3xl border border-white/10 bg-slate-950/60 p-6 transition hover:-translate-y-1 hover:border-red-500/30"
                >

                  {/* Feature Icon */}

                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-500/10 text-xl font-black text-red-400">

                    {feature.icon}

                  </span>

                  {/* Feature Title */}

                  <h3 className="mt-6 text-lg font-bold">

                    {feature.title}

                  </h3>

                  {/* Description */}

                  <p className="mt-3 text-sm leading-6 text-slate-400">

                    {feature.description}

                  </p>

                  <span className="mt-5 inline-block text-xs font-semibold uppercase tracking-wider text-slate-600">

                    Available in MetroSangam

                  </span>

                </article>

              ))}

            </div>

          </div>

        </section>

      </main>

      {/* ==========================
          FOOTER
      ========================== */}

      <footer className="bg-slate-950">

        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">

          <p>
            © 2026 MetroSangam. Moving Delhi, together.
          </p>

          <p>
            Independent commuter platform for Delhi Metro riders
          </p>

        </div>

      </footer>

      {/* ==========================
          AUTHENTICATION MODAL
      ========================== */}

      {authMode && (

        <AuthModal
          key={authMode}
          initialMode={authMode}
          onClose={closeAuthModal}
          onAuthenticated={handleAuthenticated}
        />

      )}

    </div>
  );
}

export default App;
