
import { useEffect, useRef, useState } from "react";
import { authApi } from "../../api/metroApi.js";

export default function AuthModal({
  initialMode = "login",
  onClose,
  onAuthenticated,
}) {
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const emailRef = useRef(null);

  const isLogin = mode === "login";

  useEffect(() => {
    emailRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape" && !loading) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleEscape);

    return () =>
      document.removeEventListener(
        "keydown",
        handleEscape
      );
  }, [loading, onClose]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError("");
    setNotice("");
    setForm((previous) => ({
      ...previous,
      password: "",
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const email = form.email.trim().toLowerCase();

      const result = isLogin
        ? await authApi.login({
            email,
            password: form.password,
          })
        : await authApi.register({
            name: form.name.trim(),
            email,
            password: form.password,
          });

      if (!result?.success) {
        throw new Error(
          result?.message || "Authentication failed"
        );
      }

      // Registration may be configured to require
      // a separate login instead of issuing a JWT.
      if (!result.accessToken) {
        if (!isLogin) {
          changeMode("login");
          setNotice(
            "Account created. Please sign in."
          );
          return;
        }

        throw new Error(
          "Login succeeded but no access token was returned."
        );
      }

      // Verify the JWT and obtain the user profile.
      const profile = await authApi.getMe(
        result.accessToken
      );

      const user = profile?.user;

      if (!user) {
        throw new Error(
          "Unable to retrieve your profile."
        );
      }

      onAuthenticated({
        user,
        token: result.accessToken,
      });
    } catch (err) {
      setError(
        err.message || "Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="auth-dialog-shell relative w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-6 text-white shadow-2xl shadow-black/50 sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          aria-label="Close authentication"
          className="absolute right-5 top-5 rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          ✕
        </button>

        <div className="mb-7">
          <div className="mb-5 flex items-center gap-3">
            <img
              src="/metro-mark.svg"
              alt=""
              className="h-10 w-10"
            />
            <span className="text-lg font-black">
              Metro
              <span className="text-red-500">
                Sangam
              </span>
            </span>
          </div>

          <p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-red-400">
            Your commute, connected
          </p>

          <h2
            id="auth-title"
            className="text-3xl font-black tracking-tight"
          >
            {isLogin
              ? "Welcome back"
              : "Join MetroSangam"}
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            {isLogin
              ? "Sign in to plan trips and find your travel partners."
              : "Create your account to start your metro journey."}
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"
          >
            {error}
          </p>
        )}

        {notice && (
          <p
            role="status"
            className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200"
          >
            {notice}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {!isLogin && (
            <div>
              <label
                htmlFor="auth-name"
                className="mb-2 block text-sm font-semibold text-slate-200"
              >
                Full name
              </label>

              <input
                id="auth-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={updateField}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-red-500"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="mb-2 block text-sm font-semibold text-slate-200"
            >
              Email address
            </label>

            <input
              ref={emailRef}
              id="auth-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={form.email}
              onChange={updateField}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-red-500"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-2 block text-sm font-semibold text-slate-200"
            >
              Password
            </label>

            <input
              id="auth-password"
              name="password"
              type="password"
              autoComplete={
                isLogin
                  ? "current-password"
                  : "new-password"
              }
              required
              value={form.password}
              onChange={updateField}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-red-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-red-600 px-5 py-3.5 font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : isLogin
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <p className="mt-7 text-center text-sm text-slate-400">
          {isLogin
            ? "New to MetroSangam?"
            : "Already have an account?"}{" "}
          <button
            type="button"
            disabled={loading}
            onClick={() =>
              changeMode(
                isLogin ? "register" : "login"
              )
            }
            className="font-bold text-red-400 hover:text-red-300 disabled:opacity-50"
          >
            {isLogin ? "Create account" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  );
}
