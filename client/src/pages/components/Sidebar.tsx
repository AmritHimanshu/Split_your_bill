
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

import { DELETE_BILL, GET_BILLS } from "@/utils/Apis/api";
import { useAppSelector } from "@/store/store";
import { LOGIN } from "@/utils/Paths/paths";

import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import ArrowRightIcon from "@mui/icons-material/ArrowRight";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

import Message from "./Message";

function Sidebar() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const userState = useAppSelector((state) => state.user.userState);

  const router = useRouter();
  const { username, billname } = router.query;

  const [isTrue, setIsTrue] = useState(false);
  const [bills, setBills] = useState<any[]>([]);
  const [delId, setDelId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isFetcing, setIsFetching] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    const getBills = async () => {
    setIsFetching(true);

    try {
      const res = await fetch(`${BASE_URL}/${GET_BILLS}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (res.status === 401) {
        router.push(LOGIN);
      }

      const data = await res.json();

      if (res.status !== 200) {
        setMessage({ text: data.error, type: "error" });
        const error = new Error(data.error);
        throw error;
      }

      setBills(data);
    } catch (error) {}

    setIsFetching(false);

    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 2000);
  };

    getBills();
  }, [BASE_URL, router]);

  const handleBillOnDelete = async (id: String) => {
    setDelId(`${id}`);
    setIsLoading(true);

    try {
      const res = await fetch(`${BASE_URL}/${DELETE_BILL}/${id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (res.status === 401) router.push(LOGIN);

      const data = await res.json();

      if (res.status !== 200) {
        setMessage({ text: data.error, type: "error" });
        const error = new Error(data.error);
        throw error;
      }

      router.push(`/${username}`);
      setMessage({ text: data.message, type: "success" });
    } catch (error) {}

    setIsLoading(true);

    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 2000);
  };

  const renderBills = (mobile = false) => (
    <>
      {isFetcing && (
        <div className="flex items-center gap-2 px-3 py-4 text-sm text-gray-500">
          <RestartAltIcon className="animate-spin" fontSize="small" />
          Fetching your bills...
        </div>
      )}

      {!isFetcing && bills.length === 0 && (
        <div className="mx-2 mt-3 rounded-xl border border-dashed border-gray-200 px-4 py-7 text-center">
          <ReceiptLongIcon className="mb-2 text-gray-300" style={{ fontSize: 30 }} />
          <p className="text-sm font-medium text-gray-600">
            No bills yet
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Create a bill to get started.
          </p>
        </div>
      )}

      {bills?.map((bill: any) => {
        const isActive = bill.title === billname;
        const isDeleting = isLoading && bill._id === delId;

        return (
          <div
            key={bill._id}
            className={`group flex items-center gap-1 rounded-xl px-2 py-1 transition-all duration-200 ${
              isActive
                ? "bg-emerald-50"
                : "hover:bg-gray-100"
            }`}
          >
            {isDeleting ? (
              <div className="flex items-center gap-2 px-2 py-3 text-sm font-medium text-emerald-600">
                <RestartAltIcon className="animate-spin" fontSize="small" />
                Deleting...
              </div>
            ) : (
              <>
                <Link
                  href={`/${username}/${bill.title}/${bill._id}`}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-3"
                  onClick={() => mobile && setIsTrue(false)}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-100 text-gray-500 group-hover:bg-white"
                    }`}
                  >
                    <ReceiptLongIcon fontSize="small" />
                  </div>

                  <span
                    className={`min-w-0 flex-1 truncate text-sm ${
                      isActive
                        ? "font-semibold text-emerald-800"
                        : "font-medium text-gray-700"
                    }`}
                  >
                    {bill.title}
                  </span>

                  {isActive && (
                    <ArrowRightIcon className="shrink-0 text-emerald-600" />
                  )}
                </Link>

                <button
                  type="button"
                  title={`Delete ${bill.title}`}
                  aria-label={`Delete ${bill.title}`}
                  onClick={() => handleBillOnDelete(bill._id)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 opacity-100 transition hover:bg-red-50 hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                >
                  <DeleteRoundedIcon fontSize="small" />
                </button>
              </>
            )}
          </div>
        );
      })}
    </>
  );

  const renderCreateButton = (mobile = false) => (
    <Link
      href={`/${username}/create-new-bill`}
      onClick={() => mobile && setIsTrue(false)}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-sm transition duration-200 hover:bg-emerald-700 hover:shadow-md active:scale-[0.98]"
    >
      <AddIcon fontSize="small" />
      Create New Bill
    </Link>
  );

  const renderUserSection = () => (
    <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <AccountCircleIcon fontSize="large" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-gray-800">
          {userState?.name}
        </p>
        <p className="text-xs text-gray-500">Account</p>
      </div>

      <Link
        href={LOGIN}
        title="Log out"
        aria-label="Log out"
        className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-500 transition hover:bg-red-50 hover:text-red-600"
      >
        Logout
      </Link>
    </div>
  );

  return (
    <>
      {message.text && message.type && (
        <Message text={message.text} type={message.type} />
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden h-screen w-[300px] shrink-0 flex-col border-r border-gray-200 bg-white lg:flex">
        {/* Brand */}
        <div className="border-b border-gray-100 px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <ReceiptLongIcon />
            </div>

            <div>
              <h2 className="text-lg font-bold tracking-tight text-gray-900">
                Split Your Bill
              </h2>
              <p className="text-xs text-gray-500">
                Manage expenses together
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mb-5">
            {renderCreateButton()}
          </div>

          <div className="mb-3 flex items-center justify-between px-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Your Bills
            </h3>

            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500">
              {bills.length}
            </span>
          </div>

          <div className="space-y-1">
            {renderBills()}
          </div>
        </div>

        {/* User */}
        <div className="border-t border-gray-100 p-4">
          {renderUserSection()}
        </div>
      </aside>

      {/* Mobile Navigation */}
      <div className="lg:hidden">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={() => setIsTrue(!isTrue)}
          className="fixed left-4 top-4 z-40 flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 shadow-md transition hover:bg-gray-50"
        >
          {isTrue ? <CloseIcon /> : <MenuIcon />}
        </button>

        {isTrue && (
          <div
            className="fixed inset-0 z-40 bg-gray-950/40 backdrop-blur-[2px]"
            onClick={() => setIsTrue(false)}
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[min(85vw,320px)] flex-col border-r border-gray-200 bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
            isTrue ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {/* Mobile Brand */}
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
                <ReceiptLongIcon />
              </div>

              <div>
                <h2 className="text-base font-bold text-gray-900">
                  Split Your Bill
                </h2>
                <p className="text-xs text-gray-500">
                  Manage expenses together
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setIsTrue(false)}
              className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
            >
              <CloseIcon />
            </button>
          </div>

          {/* Mobile Navigation */}
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <div className="mb-6">
              {renderCreateButton(true)}
            </div>

            <div className="mb-3 flex items-center justify-between px-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Your Bills
              </h3>

              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500">
                {bills.length}
              </span>
            </div>

            <div className="space-y-1">
              {renderBills(true)}
            </div>
          </div>

          {/* Mobile User */}
          <div className="border-t border-gray-100 p-4">
            {renderUserSection()}
          </div>
        </aside>
      </div>
    </>
  );
}

export default Sidebar;
