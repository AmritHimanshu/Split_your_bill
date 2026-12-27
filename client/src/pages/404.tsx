
import Link from "next/link";

export default function Custom404() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-5">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-100">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-10 w-10 text-emerald-700"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4" />
            <path d="M12 16h.01" />
          </svg>
        </div>

        <p className="text-sm font-bold uppercase tracking-[0.2em] text-emerald-600">
          Page not found
        </p>

        <h1 className="mt-4 text-7xl font-extrabold tracking-tight text-slate-900 sm:text-8xl">
          404
        </h1>

        <h2 className="mt-5 text-xl font-bold text-slate-800 sm:text-2xl">
          Oops! This page seems to be missing.
        </h2>

        <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500 sm:text-base">
          {"The page you're looking for doesn't exist or may have been moved."}
          {"Let's get you back on track."}
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 active:scale-[0.98]"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="m15 18-6-6 6-6" />
            <path d="M20 12H9" />
          </svg>
          Back to Home
        </Link>

        <p className="mt-12 text-xs font-medium text-slate-400">
          Split Your Bill · Making shared expenses simple.
        </p>
      </div>
    </div>
  );
}
