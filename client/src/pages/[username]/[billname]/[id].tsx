
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

import { LOGIN } from "@/utils/Paths/paths";
import { GET_SINGLE_BILL } from "@/utils/Apis/api";

import Sidebar from "../../components/Sidebar";
import Message from "@/pages/components/Message";

import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";

function BillPage() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const router = useRouter();
  const { username, billname, id } = router.query;

  const [billData, setBillData] = useState<any>();
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    const getSingleBill = async () => {
    try {
      const res = await fetch(`${BASE_URL}/${id}/${GET_SINGLE_BILL}`, {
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

      setBillData(data);
    } catch (error) {}

    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 2000);
  };

    {
      id && getSingleBill();
    }
  }, [id, BASE_URL, router]);

  const formattedDate =
    billData &&
    new Date(billData?.date).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <main className="relative flex min-w-0 flex-1 flex-col overflow-y-auto">
        {message.text && message.type && (
          <Message text={message.text} type={message.type} />
        )}

        {!billData ? (
          <div className="flex min-h-full flex-1 items-center justify-center px-5 pt-16 lg:pt-0">
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <ReceiptLongOutlinedIcon style={{ fontSize: 30 }} />
              </div>
              <p className="text-sm font-medium text-gray-500">
                Loading bill details...
              </p>
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[1500px] px-4 pb-8 pt-20 sm:px-6 md:pt-8 lg:px-8">
            {/* Page Header */}
            <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600">
                  <ReceiptLongOutlinedIcon fontSize="small" />
                  Bill Overview
                </div>

                <h1 className="break-words text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                  {billData?.title}
                </h1>

                <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                  <CalendarTodayOutlinedIcon style={{ fontSize: 16 }} />
                  Created on {formattedDate}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href={`/${username}/${billname}/${id}/addexpenses`}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md active:scale-[0.98] sm:flex-none"
                >
                  <AddIcon fontSize="small" />
                  Add Expenses
                </Link>

                <Link
                  href={`/${username}/${billname}/${id}/subtractexpenses`}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 active:scale-[0.98] sm:flex-none"
                >
                  <RemoveIcon fontSize="small" />
                  Subtract Expenses
                </Link>
              </div>
            </div>

            {/* Overview Stats */}
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <PeopleAltOutlinedIcon style={{ fontSize: 25 }} />
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Total Members
                  </p>
                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    {billData?.members?.length || 0}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <AccountBalanceWalletOutlinedIcon style={{ fontSize: 25 }} />
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500">
                    Expense Tracking
                  </p>
                  <p className="mt-1 text-lg font-bold text-gray-900">
                    Active
                  </p>
                </div>
              </div>
            </div>

            {/* Members Section */}
            <div>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Member Breakdown
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    View individual spending and payment settlements.
                  </p>
                </div>

                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  {billData?.members?.length || 0} Members
                </span>
              </div>

              {billData?.members?.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-12 text-center">
                  <PeopleAltOutlinedIcon
                    className="mb-3 text-gray-300"
                    style={{ fontSize: 40 }}
                  />
                  <p className="font-semibold text-gray-700">
                    No members found
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    There are currently no members in this bill.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 2xl:grid-cols-3">
                  {billData?.members &&
                    billData?.members.map((member: any, index: any) => (
                      <div
                        key={index}
                        className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                      >
                        {/* Member Header */}
                        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-base font-bold uppercase text-emerald-700">
                              {member.name?.charAt(0)}
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold text-gray-900">
                                {member.name}
                              </h3>
                              <p className="mt-0.5 text-xs text-gray-500">
                                Member {index + 1}
                              </p>
                            </div>
                          </div>

                          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            Active
                          </span>
                        </div>

                        {/* Total Expenses */}
                        <div className="px-5 py-5">
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                            Total Expenses
                          </p>

                          <p className="mt-2 text-2xl font-bold tracking-tight text-gray-900">
                            ₹{member.totalSpends}
                          </p>
                        </div>

                        {/* Payment Breakdown */}
                        <div className="border-t border-gray-100 bg-slate-50/70 px-5 py-4">
                          <div className="mb-4 flex items-center justify-between">
                            <h4 className="text-sm font-bold text-gray-800">
                              Pay to
                            </h4>

                            <span className="text-xs text-gray-400">
                              Settlement breakdown
                            </span>
                          </div>

                          {billData?.members.map(
                            (mbr: any, idx: any) =>
                              idx !== index && (
                                <div key={idx + index}>
                                  <div className="flex items-center justify-between gap-3 py-3">
                                    <div className="flex min-w-0 items-center gap-2">
                                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-gray-600 ring-1 ring-gray-200">
                                        {mbr?.name?.charAt(0)}
                                      </div>

                                      <span className="truncate text-sm font-medium text-gray-700">
                                        {mbr?.name}
                                      </span>
                                    </div>

                                    <div className="shrink-0 text-sm font-bold text-gray-900">
                                      {Number(member?.totalSpends) /
                                        billData.members.length >=
                                      Number(mbr?.totalSpends) /
                                        billData.members.length ? (
                                        <span>₹0</span>
                                      ) : (
                                        <span>
                                          ₹
                                          {Number(mbr?.totalSpends) /
                                            billData.members.length -
                                            Number(member?.totalSpends) /
                                              billData.members.length}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="border-b border-gray-100 last:border-0" />
                                </div>
                              )
                          )}

                          {billData?.members.length === 1 && (
                            <p className="py-3 text-center text-xs text-gray-400">
                              No other members to settle with.
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400">
              <ReceiptLongOutlinedIcon style={{ fontSize: 15 }} />
              Split Your Bill
              <span>·</span>
              Expense management made simple
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default BillPage;
