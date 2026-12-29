import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

import { LOGIN } from "@/utils/Paths/paths";
import {
  GET_SINGLE_BILL,
  GET_EXPENSES,
  GET_EXPENSE_SUMMARY,
  DELETE_EXPENSE,
} from "@/utils/Apis/api";

import Sidebar from "../../components/Sidebar";
import Message from "@/pages/components/Message";

import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

function BillPage() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const router = useRouter();
  const { username, billname, id } = router.query;

  const [billData, setBillData] = useState<any>();
  const [expenses, setExpenses] = useState<any[]>([]);
  const [isExpensesLoading, setIsExpensesLoading] = useState(false);
  const [expenseSummary, setExpenseSummary] = useState<any>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(
    null,
  );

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

  // Fetch all expenses of the selected bill
  useEffect(() => {
    if (typeof id !== "string") return;

    const getExpenses = async () => {
      setIsExpensesLoading(true);

      try {
        const res = await fetch(`${BASE_URL}/${GET_EXPENSES}/${id}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (res.status === 401) {
          router.push(LOGIN);
          return;
        }

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Unable to retrieve expenses.");
        }

        setExpenses(data.expenses || []);
      } catch (error) {
        console.error("Get expenses error:", error);

        setMessage({
          text:
            error instanceof Error
              ? error.message
              : "Unable to retrieve expenses.",
          type: "error",
        });
      } finally {
        setIsExpensesLoading(false);
      }
    };

    getExpenses();
  }, [id, BASE_URL, router]);

  // Fetch expense summary and member-wise balances
  useEffect(() => {
    if (typeof id !== "string") return;

    const getExpenseSummary = async () => {
      setIsSummaryLoading(true);

      try {
        const res = await fetch(`${BASE_URL}/${GET_EXPENSE_SUMMARY}/${id}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (res.status === 401) {
          router.push(LOGIN);
          return;
        }

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Unable to retrieve expense summary.");
        }

        setExpenseSummary(data);
      } catch (error) {
        console.error("Expense summary error:", error);

        setMessage({
          text:
            error instanceof Error
              ? error.message
              : "Unable to retrieve expense summary.",
          type: "error",
        });
      } finally {
        setIsSummaryLoading(false);
      }
    };

    getExpenseSummary();
  }, [id, BASE_URL, router]);

  const formattedDate =
    billData &&
    new Date(billData?.date).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const formatPaise = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format((amount || 0) / 100);
  };

  const refreshExpenseData = async () => {
    if (typeof id !== "string") return;

    try {
      const [expensesRes, summaryRes] = await Promise.all([
        fetch(`${BASE_URL}/${GET_EXPENSES}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
        fetch(`${BASE_URL}/${GET_EXPENSE_SUMMARY}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
      ]);

      if (expensesRes.status === 401 || summaryRes.status === 401) {
        router.push(LOGIN);
        return;
      }

      const expensesData = await expensesRes.json();
      const summaryData = await summaryRes.json();

      if (!expensesRes.ok || !summaryRes.ok) {
        throw new Error("Unable to refresh expense information.");
      }

      setExpenses(expensesData.expenses || []);
      setExpenseSummary(summaryData);
    } catch (error) {
      setMessage({
        text:
          error instanceof Error
            ? error.message
            : "Unable to refresh expense information.",
        type: "error",
      });
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this expense? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingExpenseId(expenseId);
    setMessage({ text: "", type: "" });

    try {
      const res = await fetch(`${BASE_URL}/${DELETE_EXPENSE}/${expenseId}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (res.status === 401) {
        router.push(LOGIN);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to delete expense.");
      }

      await refreshExpenseData();

      setMessage({
        text: "Expense deleted successfully.",
        type: "success",
      });
    } catch (error) {
      setMessage({
        text:
          error instanceof Error ? error.message : "Unable to delete expense.",
        type: "error",
      });
    } finally {
      setDeletingExpenseId(null);
    }
  };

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
                    Recorded Expenses
                  </p>

                  <p className="mt-1 text-2xl font-bold text-gray-900">
                    {isExpensesLoading ? "..." : expenses.length}
                  </p>
                </div>
              </div>
            </div>

            {/* Members Section */}

            {/* Members Section */}
            <div>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Member Breakdown
                  </h2>

                  <p className="mt-1 text-sm text-gray-500">
                    View how much each member paid, owes, and should receive.
                  </p>
                </div>

                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  {expenseSummary?.members?.length || 0} Members
                </span>
              </div>

              {isSummaryLoading ? (
                <div className="rounded-2xl border border-gray-100 bg-white px-5 py-12 text-center shadow-sm">
                  <p className="text-sm font-medium text-gray-500">
                    Loading member balances...
                  </p>
                </div>
              ) : !expenseSummary?.members?.length ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-12 text-center">
                  <PeopleAltOutlinedIcon
                    className="mb-3 text-gray-300"
                    style={{ fontSize: 40 }}
                  />

                  <p className="font-semibold text-gray-700">
                    No member balances available
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Add an expense to start tracking member-wise balances.
                  </p>
                </div>
              ) : (
                <>
                  {/* Overall Expense Summary */}
                  <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                      <p className="text-sm font-medium text-gray-500">
                        Total Recorded Expenses
                      </p>

                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {expenseSummary.expenseCount}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                      <p className="text-sm font-medium text-gray-500">
                        Total Expense Amount
                      </p>

                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {formatPaise(expenseSummary.totalPaidPaise)}
                      </p>
                    </div>
                  </div>

                  {/* Individual Member Balances */}
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2 2xl:grid-cols-3">
                    {expenseSummary.members.map((member: any) => {
                      const netBalance = member.netBalancePaise || 0;

                      return (
                        <div
                          key={member.memberId}
                          className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                        >
                          {/* Member Header */}
                          <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-base font-bold uppercase text-emerald-700">
                              {member.name?.charAt(0)}
                            </div>

                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold text-gray-900">
                                {member.name}
                              </h3>

                              <p className="mt-0.5 text-xs text-gray-500">
                                Member balance
                              </p>
                            </div>
                          </div>

                          {/* Payment Summary */}
                          <div className="grid grid-cols-2 gap-4 px-5 py-5">
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                Total Paid
                              </p>

                              <p className="mt-2 text-lg font-bold text-emerald-600">
                                {formatPaise(member.totalPaidPaise)}
                              </p>
                            </div>

                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                                Total Share
                              </p>

                              <p className="mt-2 text-lg font-bold text-gray-900">
                                {formatPaise(member.totalSharePaise)}
                              </p>
                            </div>
                          </div>

                          {/* Net Balance */}
                          <div className="border-t border-gray-100 bg-slate-50/70 px-5 py-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                              Net Balance
                            </p>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <p
                                className={`text-xl font-bold ${
                                  netBalance > 0
                                    ? "text-emerald-600"
                                    : netBalance < 0
                                      ? "text-red-600"
                                      : "text-gray-700"
                                }`}
                              >
                                {formatPaise(Math.abs(netBalance))}
                              </p>

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  netBalance > 0
                                    ? "bg-emerald-50 text-emerald-700"
                                    : netBalance < 0
                                      ? "bg-red-50 text-red-700"
                                      : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {netBalance > 0
                                  ? "Should Receive"
                                  : netBalance < 0
                                    ? "Owes"
                                    : "Settled"}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Expense History Section */}
            <div className="mt-10">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Expense History
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    View all recorded expenses and their split details.
                  </p>
                </div>

                <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  {expenses.length} Expenses
                </span>
              </div>

              {isExpensesLoading ? (
                <div className="rounded-2xl border border-gray-100 bg-white px-5 py-12 text-center shadow-sm">
                  <p className="text-sm font-medium text-gray-500">
                    Loading expense history...
                  </p>
                </div>
              ) : expenses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-12 text-center">
                  <ReceiptLongOutlinedIcon
                    className="mb-3 text-gray-300"
                    style={{ fontSize: 40 }}
                  />

                  <p className="font-semibold text-gray-700">
                    No expenses recorded yet
                  </p>

                  <p className="mt-1 text-sm text-gray-500">
                    Expenses added to this bill will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {expenses.map((expense: any) => (
                    <div
                      key={expense._id}
                      className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
                    >
                      {/* Expense Header */}
                      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <ReceiptLongOutlinedIcon />
                          </div>

                          <div className="min-w-0">
                            <h3 className="break-words text-base font-bold text-gray-900">
                              {expense.description}
                            </h3>

                            <p className="mt-1 text-xs text-gray-500">
                              {new Date(expense.expenseDate).toLocaleString(
                                undefined,
                                {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                  hour: "numeric",
                                  minute: "2-digit",
                                },
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                          <div className="sm:text-right">
                            <p className="text-xl font-bold text-gray-900">
                              {formatPaise(expense.amountPaise)}
                            </p>

                            <span
                              className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                                expense.splitType === "equal"
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-purple-50 text-purple-700"
                              }`}
                            >
                              {expense.splitType === "equal"
                                ? "Equal Split"
                                : "Custom Split"}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Link
                              href={`/${username}/${billname}/${id}/edit-expense/${expense._id}`}
                              className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                            >
                              <EditOutlinedIcon style={{ fontSize: 16 }} />
                              Edit
                            </Link>

                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(expense._id)}
                              disabled={deletingExpenseId === expense._id}
                              className="flex items-center gap-1.5 rounded-lg border border-red-100 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <DeleteOutlineIcon style={{ fontSize: 16 }} />
                              {deletingExpenseId === expense._id
                                ? "Deleting..."
                                : "Delete"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Payer Details */}
                      <div className="border-t border-gray-100 px-5 py-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                          Paid by
                        </p>

                        <p className="mt-1 text-sm font-semibold text-gray-800">
                          {expense.paidBy?.name || "Unknown"}
                        </p>
                      </div>

                      {/* Participant Breakdown */}
                      <div className="border-t border-gray-100 bg-slate-50/70 px-5 py-4">
                        <div className="mb-3 flex items-center justify-between">
                          <h4 className="text-sm font-bold text-gray-800">
                            Split Breakdown
                          </h4>

                          <span className="text-xs text-gray-400">
                            {expense.participants?.length || 0} Participants
                          </span>
                        </div>

                        <div className="space-y-3">
                          {expense.participants?.map((participant: any) => (
                            <div
                              key={participant.memberId}
                              className="flex items-center justify-between gap-3"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-semibold text-gray-600 ring-1 ring-gray-200">
                                  {participant.name?.charAt(0)}
                                </div>

                                <span className="truncate text-sm font-medium text-gray-700">
                                  {participant.name}
                                </span>
                              </div>

                              <span className="shrink-0 text-sm font-bold text-gray-900">
                                {new Intl.NumberFormat("en-IN", {
                                  style: "currency",
                                  currency: "INR",
                                  maximumFractionDigits: 2,
                                }).format(participant.sharePaise / 100)}
                              </span>
                            </div>
                          ))}
                        </div>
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
