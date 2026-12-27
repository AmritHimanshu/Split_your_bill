
import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAppSelector } from "@/store/store";
import { LOGIN } from "@/utils/Paths/paths";

export default function Home() {
  const userState = useAppSelector((state) => state.user.userState);

  const router = useRouter();

  useEffect(() => {
    if (!userState) router.push(LOGIN);
    else router.push(`/${userState.name}`);
  }, [router, userState]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 px-5">
      <div className="flex flex-col items-center text-center">
        {/* Brand Icon */}
        <div className="w-16 h-16 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-600/20 mb-5">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-8 h-8"
          >
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="M3 10h18" />
            <path d="M7 15h3" />
            <path d="M15 15h2" />
          </svg>
        </div>

        {/* Brand Name */}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Split Your <span className="text-emerald-600">Bill</span>
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Making shared expenses simple.
        </p>

        {/* Loading Indicator */}
        <div className="mt-9 flex items-center gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-emerald-200 border-t-emerald-600 animate-spin" />
          <span className="text-sm font-medium text-slate-500">
            Preparing your workspace...
          </span>
        </div>
      </div>
    </div>
  );
}
