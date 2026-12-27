
import { useEffect } from "react";
import { useRouter } from "next/router";
import { useAppSelector } from "@/store/store";
import { LOGIN } from "@/utils/Paths/paths";
import Sidebar from "./components/Sidebar";

export default function Home() {
  const userState = useAppSelector((state) => state.user.userState);

  const router = useRouter();

  useEffect(() => {
    if (!userState) router.push(LOGIN);
  }, [router, userState]);

  return (
    <div className="flex min-h-screen h-screen overflow-hidden bg-[#f4f7f5]">
      <Sidebar />

      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="min-h-full p-5 sm:p-8 lg:p-10">
          {/* Page Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Workspace
            </div>

            <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Dashboard
            </h1>

            <p className="mt-2 text-sm sm:text-base text-slate-500">
              Manage your shared expenses and keep track of every bill.
            </p>
          </div>

          {/* Main Content */}
          <div className="flex min-h-[calc(100vh-190px)] items-center justify-center">
            <div className="w-full max-w-2xl rounded-3xl border border-slate-200/80 bg-white px-6 py-12 sm:px-12 sm:py-16 text-center shadow-sm">
              {/* Illustration */}
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-10 w-10"
                >
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <path d="M7 8h10M7 12h4M7 16h6" />
                  <path d="M16 12h1M16 16h1" />
                </svg>
              </div>

              <div className="mt-7">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
                  Your workspace
                </p>

                <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Select a bill to get started
                </h2>

                <p className="mx-auto mt-4 max-w-md text-sm sm:text-base leading-7 text-slate-500">
                  Choose any existing bill from the sidebar to view its
                  expenses, track member contributions, and manage
                  settlements.
                </p>
              </div>

              {/* Helpful Steps */}
              <div className="mx-auto mt-10 grid max-w-md grid-cols-1 gap-4 text-left sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="text-xs font-bold text-emerald-600">
                    01
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    Select a bill
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Choose a bill from your sidebar.
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="text-xs font-bold text-emerald-600">
                    02
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    Track expenses
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Manage payments and contributions.
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <div className="text-xs font-bold text-emerald-600">
                    03
                  </div>
                  <p className="mt-2 text-sm font-semibold text-slate-800">
                    Settle up
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    See who owes whom.
                  </p>
                </div>
              </div>

              <div className="mt-9 flex items-center justify-center gap-2 text-xs text-slate-400">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                >
                  <path d="M12 8v4l3 2" />
                  <circle cx="12" cy="12" r="9" />
                </svg>
                Your expense overview will appear when you select a bill.
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
