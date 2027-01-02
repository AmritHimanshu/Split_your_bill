import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

import { LOGIN } from "@/utils/Paths/paths";
import {
  GET_SINGLE_BILL,
  GET_EXPENSES,
  GET_EXPENSE_SUMMARY,
  DELETE_EXPENSE,
  GET_ADJUSTED_BALANCES,
  GET_SETTLEMENT_SUGGESTIONS,
  CREATE_SETTLEMENT,
  GET_SETTLEMENTS,
  COMPLETE_SETTLEMENT,
  CANCEL_SETTLEMENT,
} from "@/utils/Apis/api";

import type {
  AdjustedBalanceResponse,
  SettlementSuggestionsResponse,
  SettlementSuggestion,
  SettlementRecord,
  SettlementsResponse,
} from "@/utils/Types/interfaces";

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
  const [adjustedBalances, setAdjustedBalances] =
    useState<AdjustedBalanceResponse | null>(null);
  const [isAdjustedBalancesLoading, setIsAdjustedBalancesLoading] =
    useState(false);
  const [settlementSuggestions, setSettlementSuggestions] =
    useState<SettlementSuggestionsResponse | null>(null);
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState(false);
  // Settlement History
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [isSettlementsLoading, setIsSettlementsLoading] = useState(false);
  // Track the settlement currently being completed
  const [completingSettlementId, setCompletingSettlementId] = useState<
    string | null
  >(null);
  const [isProcessingSettlement, setIsProcessingSettlement] = useState<
    string | null
  >(null);
  // Create Settlement Form
  const [selectedSuggestion, setSelectedSuggestion] =
    useState<SettlementSuggestion | null>(null);
  const [settlementAmount, setSettlementAmount] = useState("");
  const [settlementNote, setSettlementNote] = useState("");
  const [settlementDate, setSettlementDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [isCreatingSettlement, setIsCreatingSettlement] = useState(false);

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

  // Fetch settlement-adjusted balances
  useEffect(() => {
    if (typeof id !== "string") return;

    const getAdjustedBalances = async () => {
      setIsAdjustedBalancesLoading(true);

      try {
        const res = await fetch(`${BASE_URL}/${GET_ADJUSTED_BALANCES}/${id}`, {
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
          throw new Error(
            data.error || "Unable to retrieve settlement balances.",
          );
        }

        setAdjustedBalances(data);
      } catch (error) {
        console.error("Adjusted balances error:", error);

        setMessage({
          text:
            error instanceof Error
              ? error.message
              : "Unable to retrieve settlement balances.",
          type: "error",
        });
      } finally {
        setIsAdjustedBalancesLoading(false);
      }
    };

    getAdjustedBalances();
  }, [id, BASE_URL, router]);

  // Fetch automatic settlement suggestions
  useEffect(() => {
    if (typeof id !== "string") return;

    const getSettlementSuggestions = async () => {
      setIsSuggestionsLoading(true);

      try {
        const res = await fetch(
          `${BASE_URL}/${GET_SETTLEMENT_SUGGESTIONS}/${id}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
          },
        );

        if (res.status === 401) {
          router.push(LOGIN);
          return;
        }

        const data = await res.json();

        if (!res.ok) {
          throw new Error(
            data.error || "Unable to retrieve settlement suggestions.",
          );
        }

        setSettlementSuggestions(data);
      } catch (error) {
        console.error("Settlement suggestions error:", error);

        setMessage({
          text:
            error instanceof Error
              ? error.message
              : "Unable to retrieve settlement suggestions.",
          type: "error",
        });
      } finally {
        setIsSuggestionsLoading(false);
      }
    };

    getSettlementSuggestions();
  }, [id, BASE_URL, router]);

  // Fetch settlement history
  useEffect(() => {
    if (typeof id !== "string") return;

    const getSettlements = async () => {
      setIsSettlementsLoading(true);

      try {
        const res = await fetch(`${BASE_URL}/${GET_SETTLEMENTS}/${id}`, {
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

        const data = (await res.json()) as SettlementsResponse & {
          error?: string;
        };

        if (!res.ok) {
          throw new Error(
            data.error || "Unable to retrieve settlement history.",
          );
        }

        setSettlements(data.settlements || []);
      } catch (error) {
        console.error("Settlement history error:", error);

        setMessage({
          text:
            error instanceof Error
              ? error.message
              : "Unable to retrieve settlement history.",
          type: "error",
        });
      } finally {
        setIsSettlementsLoading(false);
      }
    };

    getSettlements();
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

  const handleCreateSettlement = async () => {
    if (!selectedSuggestion || typeof id !== "string") {
      return;
    }

    // Validate amount
    const amount = Number(settlementAmount);

    if (
      !settlementAmount.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !/^\d+(\.\d{1,2})?$/.test(settlementAmount.trim())
    ) {
      setMessage({
        text: "Please enter a valid settlement amount.",
        type: "error",
      });
      return;
    }

    if (!settlementDate) {
      setMessage({
        text: "Please select a settlement date.",
        type: "error",
      });
      return;
    }

    setIsCreatingSettlement(true);

    try {
      const res = await fetch(`${BASE_URL}/${CREATE_SETTLEMENT}/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          fromMemberId: selectedSuggestion.fromMemberId,
          toMemberId: selectedSuggestion.toMemberId,
          amount,
          settlementDate: new Date(
            `${settlementDate}T00:00:00.000Z`,
          ).toISOString(),
          note: settlementNote.trim(),
        }),
      });

      if (res.status === 401) {
        router.push(LOGIN);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to create settlement.");
      }

      setMessage({
        text: data.message || "Settlement recorded successfully!",
        type: "success",
      });

      // Close and reset the form
      setSelectedSuggestion(null);
      setSettlementAmount("");
      setSettlementNote("");
      setSettlementDate(new Date().toISOString().split("T")[0]);

      // Refresh settlement history, adjusted balances and suggestions
      const [settlementRes, balanceRes, suggestionRes] = await Promise.all([
        fetch(`${BASE_URL}/${GET_SETTLEMENTS}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
        fetch(`${BASE_URL}/${GET_ADJUSTED_BALANCES}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
        fetch(`${BASE_URL}/${GET_SETTLEMENT_SUGGESTIONS}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
      ]);

      if (
        settlementRes.status === 401 ||
        balanceRes.status === 401 ||
        suggestionRes.status === 401
      ) {
        router.push(LOGIN);
        return;
      }

      if (!settlementRes.ok || !balanceRes.ok || !suggestionRes.ok) {
        throw new Error(
          "Settlement was recorded, but refreshing the data failed. Please reload the page.",
        );
      }

      const [settlementData, balanceData, suggestionData] = await Promise.all([
        settlementRes.json(),
        balanceRes.json(),
        suggestionRes.json(),
      ]);

      setSettlements(settlementData.settlements || []);
      setAdjustedBalances(balanceData);
      setSettlementSuggestions(suggestionData);
    } catch (error) {
      console.error("Create settlement error:", error);

      setMessage({
        text:
          error instanceof Error
            ? error.message
            : "Unable to create settlement.",
        type: "error",
      });
    } finally {
      setIsCreatingSettlement(false);
    }
  };

  const handleCompleteSettlement = async (settlementId: string) => {
    if (typeof id !== "string") return;

    const confirmed = window.confirm(
      "Are you sure you want to mark this settlement as completed? This action cannot be reversed.",
    );

    if (!confirmed) return;

    setCompletingSettlementId(settlementId);

    try {
      const res = await fetch(
        `${BASE_URL}/${COMPLETE_SETTLEMENT}/${settlementId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        },
      );

      if (res.status === 401) {
        router.push(LOGIN);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to complete settlement.");
      }

      // Refresh all settlement-related data
      const [settlementRes, balanceRes, suggestionRes] = await Promise.all([
        fetch(`${BASE_URL}/${GET_SETTLEMENTS}/${id}`, {
          credentials: "include",
        }),
        fetch(`${BASE_URL}/${GET_ADJUSTED_BALANCES}/${id}`, {
          credentials: "include",
        }),
        fetch(`${BASE_URL}/${GET_SETTLEMENT_SUGGESTIONS}/${id}`, {
          credentials: "include",
        }),
      ]);

      if (
        settlementRes.status === 401 ||
        balanceRes.status === 401 ||
        suggestionRes.status === 401
      ) {
        router.push(LOGIN);
        return;
      }

      if (!settlementRes.ok || !balanceRes.ok || !suggestionRes.ok) {
        throw new Error(
          "Settlement completed, but refreshing the dashboard failed. Please reload the page.",
        );
      }

      const [settlementData, balanceData, suggestionData] = await Promise.all([
        settlementRes.json(),
        balanceRes.json(),
        suggestionRes.json(),
      ]);

      setSettlements(settlementData.settlements || []);
      setAdjustedBalances(balanceData);
      setSettlementSuggestions(suggestionData);

      setMessage({
        text: data.message || "Settlement completed successfully!",
        type: "success",
      });
    } catch (error) {
      console.error("Complete settlement error:", error);

      setMessage({
        text:
          error instanceof Error
            ? error.message
            : "Unable to complete settlement.",
        type: "error",
      });
    } finally {
      setCompletingSettlementId(null);
    }
  };

  const handleCancelSettlement = async (settlementId: string) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this pending settlement? The amount will become available in automatic settlement suggestions again.",
    );

    if (!confirmed) return;

    try {
      setIsProcessingSettlement(settlementId);

      const response = await fetch(
        `${BASE_URL}/${CANCEL_SETTLEMENT}/${settlementId}`,
        {
          method: "PATCH",
          credentials: "include",
        },
      );

      if (response.status === 401) {
        router.push(LOGIN);
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to cancel settlement.");
      }

      // Refresh settlement history, adjusted balances and suggestions.
      const [settlementRes, balanceRes, suggestionRes] = await Promise.all([
        fetch(`${BASE_URL}/${GET_SETTLEMENTS}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
        fetch(`${BASE_URL}/${GET_ADJUSTED_BALANCES}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
        fetch(`${BASE_URL}/${GET_SETTLEMENT_SUGGESTIONS}/${id}`, {
          method: "GET",
          credentials: "include",
        }),
      ]);

      if (
        settlementRes.status === 401 ||
        balanceRes.status === 401 ||
        suggestionRes.status === 401
      ) {
        router.push(LOGIN);
        return;
      }

      if (!settlementRes.ok || !balanceRes.ok || !suggestionRes.ok) {
        throw new Error(
          "Settlement was cancelled, but refreshing the data failed. Please reload the page.",
        );
      }

      const [settlementData, balanceData, suggestionData] = await Promise.all([
        settlementRes.json(),
        balanceRes.json(),
        suggestionRes.json(),
      ]);

      setSettlements(settlementData.settlements || []);
      setAdjustedBalances(balanceData);
      setSettlementSuggestions(suggestionData);
    } catch (error: any) {
      alert(
        error.message || "Something went wrong while cancelling settlement.",
      );
    } finally {
      setIsProcessingSettlement(null);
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
                      // Original balance from expense summary
                      const netBalance = member.netBalancePaise || 0;

                      // Settlement-adjusted balance from adjusted balances API
                      const adjustedMember = adjustedBalances?.members.find(
                        (item) => item.memberId === member.memberId,
                      );

                      const adjustedNetBalance =
                        adjustedMember?.adjustedBalancePaise ?? netBalance;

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

                          {/* Original Expense Balance */}
                          <div className="border-t border-gray-100 bg-slate-50/70 px-5 py-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                              Original Expense Balance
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

                          {/* Settlement-Adjusted Balance */}
                          <div className="border-t border-gray-100 bg-white px-5 py-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                              Current Outstanding Balance
                            </p>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <p
                                className={`text-xl font-bold ${
                                  adjustedNetBalance > 0
                                    ? "text-emerald-600"
                                    : adjustedNetBalance < 0
                                      ? "text-red-600"
                                      : "text-gray-700"
                                }`}
                              >
                                {formatPaise(Math.abs(adjustedNetBalance))}
                              </p>

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  adjustedNetBalance > 0
                                    ? "bg-emerald-50 text-emerald-700"
                                    : adjustedNetBalance < 0
                                      ? "bg-red-50 text-red-700"
                                      : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {adjustedNetBalance > 0
                                  ? "Should Receive"
                                  : adjustedNetBalance < 0
                                    ? "Owes"
                                    : "Settled"}
                              </span>
                            </div>

                            {adjustedMember && (
                              <p className="mt-2 text-xs text-gray-500">
                                Payments sent:{" "}
                                {formatPaise(adjustedMember.paymentsSentPaise)}
                                {" · "}
                                Payments received:{" "}
                                {formatPaise(
                                  adjustedMember.paymentsReceivedPaise,
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {/* Settlement Overview */}
            <div className="mt-8">
              <h2 className="text-2xl font-semibold mb-4">
                Settlement Overview
              </h2>

              {isAdjustedBalancesLoading ? (
                <p className="text-gray-500">Loading settlement balances...</p>
              ) : adjustedBalances ? (
                <>
                  {/* Settlement Statistics */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                    <div className="p-4 rounded-lg border">
                      <p className="text-sm text-gray-500">
                        Members Owing Money
                      </p>
                      <p className="text-2xl font-semibold">
                        {
                          adjustedBalances.members.filter(
                            (member) => member.adjustedBalancePaise < 0,
                          ).length
                        }
                      </p>
                    </div>

                    <div className="p-4 rounded-lg border">
                      <p className="text-sm text-gray-500">
                        Members Owed Money
                      </p>
                      <p className="text-2xl font-semibold">
                        {
                          adjustedBalances.members.filter(
                            (member) => member.adjustedBalancePaise > 0,
                          ).length
                        }
                      </p>
                    </div>

                    <div className="p-4 rounded-lg border">
                      <p className="text-sm text-gray-500">
                        Completed Settlements
                      </p>
                      <p className="text-2xl font-semibold">
                        {adjustedBalances.completedSettlementCount}
                      </p>
                    </div>
                  </div>

                  {/* Member Adjusted Balances */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {adjustedBalances.members.map((member) => (
                      <div
                        key={member.memberId}
                        className="p-4 rounded-lg border shadow-sm"
                      >
                        <h3 className="font-semibold text-lg">{member.name}</h3>

                        {member.adjustedBalancePaise > 0 ? (
                          <p className="mt-2 text-green-600 font-medium">
                            Gets back {formatPaise(member.adjustedBalancePaise)}
                          </p>
                        ) : member.adjustedBalancePaise < 0 ? (
                          <p className="mt-2 text-red-600 font-medium">
                            Owes{" "}
                            {formatPaise(Math.abs(member.adjustedBalancePaise))}
                          </p>
                        ) : (
                          <p className="mt-2 text-gray-500 font-medium">
                            Settled
                          </p>
                        )}

                        <div className="mt-3 text-sm text-gray-500 space-y-1">
                          <p>
                            Expense balance:{" "}
                            {formatPaise(member.expenseNetBalancePaise)}
                          </p>
                          <p>
                            Payments sent:{" "}
                            {formatPaise(member.paymentsSentPaise)}
                          </p>
                          <p>
                            Payments received:{" "}
                            {formatPaise(member.paymentsReceivedPaise)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pending Settlement Information */}
                  <p className="mt-4 text-sm text-gray-500">
                    Pending settlements:{" "}
                    {adjustedBalances.pendingSettlementCount}
                  </p>
                </>
              ) : (
                <p className="text-gray-500">
                  Settlement information is currently unavailable.
                </p>
              )}
            </div>

            {/* Automatic Settlement Suggestions */}
            <div className="mt-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-2xl font-semibold">
                    Suggested Settlements
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Recommended payments to settle all outstanding balances.
                  </p>
                </div>

                {settlementSuggestions && (
                  <span className="text-sm text-gray-500">
                    {settlementSuggestions.suggestionCount} suggested payments
                  </span>
                )}
              </div>

              {isSuggestionsLoading ? (
                <p className="text-gray-500">
                  Generating settlement suggestions...
                </p>
              ) : settlementSuggestions ? (
                settlementSuggestions.suggestions.length > 0 ? (
                  <>
                    {/* Total Suggested Amount */}
                    <div className="p-5 rounded-lg border mb-5">
                      <p className="text-sm text-gray-500">
                        Total Amount to Settle
                      </p>

                      <p className="text-3xl font-bold mt-1">
                        {formatPaise(settlementSuggestions.totalSuggestedPaise)}
                      </p>

                      <p className="text-sm text-gray-500 mt-2">
                        These payments will settle the current outstanding
                        balances when successfully completed.
                      </p>
                    </div>

                    {/* Suggested Payments */}
                    <div className="space-y-4">
                      {settlementSuggestions.suggestions.map(
                        (suggestion, index) => (
                          <div
                            key={`${suggestion.fromMemberId}-${suggestion.toMemberId}-${index}`}
                            className="p-4 rounded-lg border shadow-sm"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                              <div>
                                <p className="font-semibold text-lg">
                                  {suggestion.fromMemberName}
                                </p>

                                <p className="text-sm text-gray-500">Pays</p>

                                <p className="font-semibold text-lg">
                                  {suggestion.toMemberName}
                                </p>
                              </div>

                              <div className="sm:text-right">
                                <p className="text-sm text-gray-500">
                                  Suggested Amount
                                </p>

                                <p className="text-xl font-bold">
                                  {formatPaise(suggestion.amountPaise)}
                                </p>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedSuggestion(suggestion);
                                    setSettlementAmount(
                                      (suggestion.amountPaise / 100).toFixed(2),
                                    );
                                    setSettlementNote("");
                                    setSettlementDate(
                                      new Date().toISOString().split("T")[0],
                                    );
                                  }}
                                  className="mt-3 px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition"
                                >
                                  Record Payment
                                </button>
                              </div>
                            </div>

                            {/* Create Settlement Form */}
                            {selectedSuggestion?.fromMemberId ===
                              suggestion.fromMemberId &&
                              selectedSuggestion?.toMemberId ===
                                suggestion.toMemberId && (
                                <div className="mt-6 border-t border-gray-200 pt-6">
                                  <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-xl font-semibold">
                                      Record Settlement
                                    </h2>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedSuggestion(null)
                                      }
                                      className="text-gray-500 hover:text-red-500 text-xl"
                                    >
                                      &times;
                                    </button>
                                  </div>

                                  {/* Payment Participants */}
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
                                    <div>
                                      <label className="block text-sm font-medium mb-2">
                                        Paid By
                                      </label>

                                      <input
                                        type="text"
                                        value={
                                          selectedSuggestion.fromMemberName
                                        }
                                        disabled
                                        className="w-full p-3 border rounded-lg bg-gray-100"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-sm font-medium mb-2">
                                        Paid To
                                      </label>

                                      <input
                                        type="text"
                                        value={selectedSuggestion.toMemberName}
                                        disabled
                                        className="w-full p-3 border rounded-lg bg-gray-100"
                                      />
                                    </div>
                                  </div>

                                  {/* Amount */}
                                  <div className="mb-5">
                                    <label className="block text-sm font-medium mb-2">
                                      Settlement Amount (₹)
                                    </label>

                                    <input
                                      type="number"
                                      min="0.01"
                                      step="0.01"
                                      value={settlementAmount}
                                      onChange={(e) =>
                                        setSettlementAmount(e.target.value)
                                      }
                                      placeholder="Enter settlement amount"
                                      className="w-full p-3 border rounded-lg"
                                    />
                                  </div>

                                  {/* Settlement Date */}
                                  <div className="mb-5">
                                    <label className="block text-sm font-medium mb-2">
                                      Settlement Date
                                    </label>

                                    <input
                                      type="date"
                                      value={settlementDate}
                                      onChange={(e) =>
                                        setSettlementDate(e.target.value)
                                      }
                                      className="w-full p-3 border rounded-lg"
                                    />
                                  </div>

                                  {/* Note */}
                                  <div className="mb-6">
                                    <label className="block text-sm font-medium mb-2">
                                      Note (Optional)
                                    </label>

                                    <textarea
                                      value={settlementNote}
                                      onChange={(e) =>
                                        setSettlementNote(e.target.value)
                                      }
                                      placeholder="E.g. Paid through UPI"
                                      rows={3}
                                      maxLength={300}
                                      className="w-full p-3 border rounded-lg resize-none"
                                    />
                                  </div>

                                  {/* Submit */}
                                  <button
                                    type="button"
                                    onClick={handleCreateSettlement}
                                    disabled={isCreatingSettlement}
                                    className="w-full sm:w-auto px-6 py-3 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                                  >
                                    {isCreatingSettlement
                                      ? "Recording..."
                                      : "Record Settlement"}
                                  </button>
                                </div>
                              )}
                          </div>
                        ),
                      )}
                    </div>
                  </>
                ) : (
                  <div className="p-5 rounded-lg border">
                    <p className="font-semibold">Everyone is settled!</p>
                    <p className="text-sm text-gray-500 mt-1">
                      There are no outstanding balances requiring payment.
                    </p>
                  </div>
                )
              ) : (
                <p className="text-gray-500">
                  Settlement suggestions are currently unavailable.
                </p>
              )}
            </div>

            {/* Settlement History */}
            <div className="mt-10">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-2xl font-semibold">Settlement History</h2>

                  <p className="text-sm text-gray-500 mt-1">
                    Track all recorded payments between bill members.
                  </p>
                </div>

                <span className="text-sm text-gray-500">
                  {settlements.length} recorded settlements
                </span>
              </div>

              {isSettlementsLoading ? (
                <p className="text-gray-500">Loading settlement history...</p>
              ) : settlements.length > 0 ? (
                <div className="space-y-4">
                  {settlements.map((settlement) => (
                    <div
                      key={settlement._id}
                      className="p-5 border rounded-xl shadow-sm"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        {/* Payment Details */}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-lg">
                              {settlement.fromMemberName}
                            </h3>

                            <span className="text-gray-400">→</span>

                            <h3 className="font-semibold text-lg">
                              {settlement.toMemberName}
                            </h3>
                          </div>

                          <p className="text-sm text-gray-500 mt-2">
                            Date:{" "}
                            {new Date(
                              settlement.settlementDate,
                            ).toLocaleDateString("en-IN")}
                          </p>

                          {settlement.note && (
                            <p className="text-sm text-gray-500 mt-1">
                              Note: {settlement.note}
                            </p>
                          )}

                          {settlement.completedAt && (
                            <p className="text-sm text-gray-500 mt-1">
                              Completed on:{" "}
                              {new Date(
                                settlement.completedAt,
                              ).toLocaleDateString("en-IN")}
                            </p>
                          )}
                        </div>

                        {/* Amount, Status and Completion Action */}
                        <div className="sm:text-right">
                          <p className="text-xl font-bold">
                            {formatPaise(settlement.amountPaise)}
                          </p>

                          <span
                            className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${
                              settlement.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : "bg-yellow-100 text-yellow-700"
                            }`}
                          >
                            {settlement.status.toUpperCase()}
                          </span>

                          {/* Complete Pending Settlement */}
                          {settlement.status === "pending" && (
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() =>
                                  handleCompleteSettlement(settlement._id)
                                }
                                disabled={
                                  completingSettlementId !== null ||
                                  isProcessingSettlement !== null
                                }
                                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {completingSettlementId === settlement._id
                                  ? "Completing..."
                                  : "Mark as Completed"}
                              </button>

                              <button
                                onClick={() =>
                                  handleCancelSettlement(settlement._id)
                                }
                                disabled={
                                  completingSettlementId !== null ||
                                  isProcessingSettlement !== null
                                }
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isProcessingSettlement === settlement._id
                                  ? "Cancelling..."
                                  : "Cancel"}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 border rounded-xl text-center">
                  <p className="font-semibold">No settlements recorded yet.</p>

                  <p className="text-sm text-gray-500 mt-1">
                    Recorded payments will appear here.
                  </p>
                </div>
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
