import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

import { LOGIN } from "@/utils/Paths/paths";
import {
  GET_SINGLE_BILL,
  GET_SINGLE_EXPENSE,
  UPDATE_EXPENSE,
} from "@/utils/Apis/api";
import { EXPENSE_CATEGORIES } from "@/utils/Constants/expenseCategories";

import Sidebar from "@/pages/components/Sidebar";
import Message from "@/pages/components/Message";

import RestartAltIcon from "@mui/icons-material/RestartAlt";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";

interface Member {
  _id: string;
  name: string;
}

interface CustomShare {
  [memberId: string]: string;
}

function toLocalDateTime(date: string | Date) {
  const parsedDate = new Date(date);
  const offset = parsedDate.getTimezoneOffset() * 60000;

  return new Date(parsedDate.getTime() - offset).toISOString().slice(0, 16);
}

function toPaise(value: string): number | null {
  const trimmedValue = value.trim();

  if (!/^\d+(\.\d{1,2})?$/.test(trimmedValue)) {
    return null;
  }

  const paise = Math.round(Number(trimmedValue) * 100);

  if (!Number.isSafeInteger(paise) || paise <= 0) {
    return null;
  }

  return paise;
}

function EditExpense() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const router = useRouter();

  const { username, billname, id, expenseId } = router.query;

  const [members, setMembers] = useState<Member[]>([]);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Other");
  const [paidBy, setPaidBy] = useState("");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [splitType, setSplitType] = useState<"equal" | "custom">("equal");
  const [customShares, setCustomShares] = useState<CustomShare>({});
  const [expenseDate, setExpenseDate] = useState("");

  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [message, setMessage] = useState({
    text: "",
    type: "",
  });

  const [errors, setErrors] = useState({
    description: "",
    category: "",
    amount: "",
    paidBy: "",
    participants: "",
    expenseDate: "",
    customShares: "",
  });

  const billDetailsUrl =
    typeof username === "string" &&
    typeof billname === "string" &&
    typeof id === "string"
      ? `/${username}/${billname}/${id}`
      : "/";

  // FETCH BILL AND EXISTING EXPENSE
  useEffect(() => {
    if (
      !router.isReady ||
      typeof id !== "string" ||
      typeof expenseId !== "string"
    ) {
      return;
    }

    const fetchData = async () => {
      setIsPageLoading(true);

      try {
        const [billRes, expenseRes] = await Promise.all([
          fetch(`${BASE_URL}/${id}/${GET_SINGLE_BILL}`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
          }),

          fetch(`${BASE_URL}/${GET_SINGLE_EXPENSE}/${expenseId}`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
          }),
        ]);

        if (billRes.status === 401 || expenseRes.status === 401) {
          router.push(LOGIN);
          return;
        }

        const billData = await billRes.json();
        const expenseData = await expenseRes.json();

        if (!billRes.ok) {
          throw new Error(billData.error || "Unable to fetch bill details.");
        }

        if (!expenseRes.ok) {
          throw new Error(
            expenseData.error || "Unable to fetch expense details.",
          );
        }

        const expense = expenseData.expense;

        if (!expense) {
          throw new Error("Expense details not found.");
        }

        setMembers(billData.members || []);

        setDescription(expense.description);
        setAmount((expense.amountPaise / 100).toFixed(2));
        setCategory(
          EXPENSE_CATEGORIES.includes(expense.category)
            ? expense.category
            : "Other",
        );
        setPaidBy(expense.paidBy.memberId);

        const selectedParticipants = expense.participants.map(
          (participant: any) => participant.memberId,
        );

        setParticipantIds(selectedParticipants);
        setSplitType(expense.splitType);

        const initialCustomShares: CustomShare = {};

        expense.participants.forEach((participant: any) => {
          initialCustomShares[participant.memberId] = (
            participant.sharePaise / 100
          ).toFixed(2);
        });

        setCustomShares(initialCustomShares);

        setExpenseDate(toLocalDateTime(expense.expenseDate));
      } catch (error) {
        setMessage({
          text:
            error instanceof Error
              ? error.message
              : "Unable to load expense details.",
          type: "error",
        });
      } finally {
        setIsPageLoading(false);
      }
    };

    fetchData();
  }, [router.isReady, id, expenseId, BASE_URL, router]);

  // HANDLE PARTICIPANT SELECTION
  const handleParticipantChange = (memberId: string) => {
    setParticipantIds((previous) => {
      const alreadySelected = previous.includes(memberId);

      if (alreadySelected) {
        return previous.filter((id) => id !== memberId);
      }

      return [...previous, memberId];
    });

    setCustomShares((previous) => {
      const updated = { ...previous };

      if (memberId in updated) {
        delete updated[memberId];
      } else {
        updated[memberId] = "";
      }

      return updated;
    });

    setErrors((previous) => ({
      ...previous,
      participants: "",
      customShares: "",
    }));
  };

  // HANDLE CUSTOM SHARE CHANGE
  const handleCustomShareChange = (memberId: string, value: string) => {
    setCustomShares((previous) => ({
      ...previous,
      [memberId]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      customShares: "",
    }));
  };

  // UPDATE EXPENSE
  const handleUpdateExpense = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setMessage({ text: "", type: "" });

    const newErrors = {
      description: "",
      category: "",
      amount: "",
      paidBy: "",
      participants: "",
      expenseDate: "",
      customShares: "",
    };

    let hasError = false;

    if (!description.trim()) {
      newErrors.description = "Description is required.";
      hasError = true;
    }

    if (
      !EXPENSE_CATEGORIES.includes(
        category as (typeof EXPENSE_CATEGORIES)[number],
      )
    ) {
      newErrors.category = "Please select a valid expense category.";
      hasError = true;
    }

    const amountPaise = toPaise(amount);

    if (amountPaise === null) {
      newErrors.amount = "Enter a valid amount greater than zero.";
      hasError = true;
    }

    if (!paidBy) {
      newErrors.paidBy = "Please select who paid.";
      hasError = true;
    }

    if (participantIds.length === 0) {
      newErrors.participants = "Select at least one participant.";
      hasError = true;
    }

    if (!expenseDate || Number.isNaN(new Date(expenseDate).getTime())) {
      newErrors.expenseDate = "Please select a valid expense date.";
      hasError = true;
    }

    let customSharesPayload: {
      memberId: string;
      amount: string;
    }[] = [];

    if (splitType === "custom" && amountPaise !== null) {
      let totalCustomShares = 0;

      for (const memberId of participantIds) {
        const sharePaise = toPaise(customShares[memberId] || "");

        if (sharePaise === null) {
          newErrors.customShares =
            "Enter a valid share for every selected participant.";
          hasError = true;
          break;
        }

        totalCustomShares += sharePaise;

        customSharesPayload.push({
          memberId,
          amount: (sharePaise / 100).toFixed(2),
        });
      }

      if (!hasError && totalCustomShares !== amountPaise) {
        newErrors.customShares =
          "The total of custom shares must equal the expense amount.";
        hasError = true;
      }
    }

    setErrors(newErrors);

    if (hasError || amountPaise === null) return;

    setIsSubmitting(true);

    try {
      const payload: any = {
        description: description.trim(),
        category,
        amount: (amountPaise / 100).toFixed(2),
        paidBy,
        participantIds,
        splitType,
        expenseDate: new Date(expenseDate).toISOString(),
      };

      if (splitType === "custom") {
        payload.customShares = customSharesPayload;
      }

      const res = await fetch(`${BASE_URL}/${UPDATE_EXPENSE}/${expenseId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        router.push(LOGIN);
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to update expense.");
      }

      setMessage({
        text: "Expense updated successfully.",
        type: "success",
      });

      await router.push(billDetailsUrl);
    } catch (error) {
      setMessage({
        text:
          error instanceof Error ? error.message : "Unable to update expense.",
        type: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <Sidebar />

      <main className="flex-1 min-w-0 overflow-y-auto px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-3xl">
          {message.text && message.type && (
            <Message text={message.text} type={message.type} />
          )}

          {/* HEADER */}
          <div className="mb-8">
            <Link
              href={billDetailsUrl}
              className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-emerald-700"
            >
              <ArrowBackIcon style={{ fontSize: 18 }} />
              Back to bill
            </Link>

            <p className="mb-2 text-sm font-semibold text-emerald-600">
              EXPENSE MANAGEMENT
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Edit Expense
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Update the expense details and adjust how it is shared.
            </p>
          </div>

          {isPageLoading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
              <p className="mt-4 text-sm text-slate-500">
                Loading expense details...
              </p>
            </div>
          ) : (
            <form onSubmit={handleUpdateExpense} className="space-y-6">
              {/* EXPENSE DETAILS */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-6">
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <EditOutlinedIcon />
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">
                    Expense details
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Update the basic information about this expense.
                  </p>
                </div>

                <div className="space-y-5">
                  {/* DESCRIPTION */}
                  <div>
                    <label
                      htmlFor="description"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Description
                    </label>

                    <input
                      id="description"
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="e.g. Dinner, Hotel booking"
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />

                    {errors.description && (
                      <p className="mt-2 text-xs text-red-500">
                        {errors.description}
                      </p>
                    )}
                  </div>

                  {/* CATEGORY */}
                  <div>
                    <label
                      htmlFor="category"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Expense category
                    </label>

                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    >
                      {EXPENSE_CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>

                    {errors.category && (
                      <p className="mt-2 text-xs text-red-500">
                        {errors.category}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-slate-400">
                      Choose the category that best describes this expense.
                    </p>
                  </div>

                  {/* AMOUNT */}
                  <div>
                    <label
                      htmlFor="amount"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Total amount
                    </label>

                    <div className="flex h-12 overflow-hidden rounded-xl border border-slate-200 transition focus-within:border-emerald-500 focus-within:ring-4 focus-within:ring-emerald-500/10">
                      <div className="flex items-center border-r border-slate-200 bg-slate-50 px-4 font-semibold text-slate-500">
                        ₹
                      </div>

                      <input
                        id="amount"
                        type="text"
                        inputMode="decimal"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="Enter amount"
                        className="w-full px-4 text-sm text-slate-800 outline-none"
                      />
                    </div>

                    {errors.amount && (
                      <p className="mt-2 text-xs text-red-500">
                        {errors.amount}
                      </p>
                    )}
                  </div>

                  {/* DATE */}
                  <div>
                    <label
                      htmlFor="expenseDate"
                      className="mb-2 block text-sm font-semibold text-slate-700"
                    >
                      Expense date and time
                    </label>

                    <input
                      id="expenseDate"
                      type="datetime-local"
                      value={expenseDate}
                      onChange={(e) => setExpenseDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                    />

                    {errors.expenseDate && (
                      <p className="mt-2 text-xs text-red-500">
                        {errors.expenseDate}
                      </p>
                    )}
                  </div>
                </div>
              </section>

              {/* PAYER */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="text-lg font-bold text-slate-900">Who paid?</h2>

                <p className="mb-5 mt-1 text-sm text-slate-500">
                  Select the member who paid the total amount.
                </p>

                <select
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                >
                  <option value="">Select payer</option>

                  {members.map((member) => (
                    <option key={member._id} value={member._id}>
                      {member.name}
                    </option>
                  ))}
                </select>

                {errors.paidBy && (
                  <p className="mt-2 text-xs text-red-500">{errors.paidBy}</p>
                )}
              </section>

              {/* PARTICIPANTS */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="text-lg font-bold text-slate-900">
                  Split between
                </h2>

                <p className="mb-5 mt-1 text-sm text-slate-500">
                  Select everyone who should share this expense. The payer does
                  not have to be a participant.
                </p>

                <div className="space-y-3">
                  {members.map((member) => {
                    const isSelected = participantIds.includes(member._id);

                    return (
                      <label
                        key={member._id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition ${
                          isSelected
                            ? "border-emerald-300 bg-emerald-50/60"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                            {member.name.charAt(0).toUpperCase()}
                          </div>

                          <span className="text-sm font-semibold text-slate-800">
                            {member.name}
                          </span>
                        </div>

                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleParticipantChange(member._id)}
                          className="h-4 w-4 accent-emerald-600"
                        />
                      </label>
                    );
                  })}
                </div>

                {errors.participants && (
                  <p className="mt-3 text-xs text-red-500">
                    {errors.participants}
                  </p>
                )}
              </section>

              {/* SPLIT TYPE */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="text-lg font-bold text-slate-900">Split type</h2>

                <p className="mb-5 mt-1 text-sm text-slate-500">
                  Choose how the expense should be divided.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setSplitType("equal")}
                    className={`rounded-xl border p-4 text-left transition ${
                      splitType === "equal"
                        ? "border-emerald-400 bg-emerald-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-800">
                      Equal Split
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Divide the amount equally among all selected participants.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSplitType("custom")}
                    className={`rounded-xl border p-4 text-left transition ${
                      splitType === "custom"
                        ? "border-emerald-400 bg-emerald-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <p className="text-sm font-bold text-slate-800">
                      Custom Split
                    </p>

                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Set a different share for each participant.
                    </p>
                  </button>
                </div>

                {/* CUSTOM SHARES */}
                {splitType === "custom" && (
                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <h3 className="mb-1 text-sm font-bold text-slate-800">
                      Custom participant shares
                    </h3>

                    <p className="mb-4 text-xs text-slate-500">
                      Enter the amount each participant is responsible for.
                    </p>

                    {participantIds.length === 0 ? (
                      <p className="rounded-xl bg-amber-50 p-4 text-xs text-amber-700">
                        Select participants above to enter their shares.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {members
                          .filter((member) =>
                            participantIds.includes(member._id),
                          )
                          .map((member) => (
                            <div
                              key={member._id}
                              className="flex items-center gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-slate-700">
                                  {member.name}
                                </p>
                              </div>

                              <div className="flex h-11 w-36 shrink-0 items-center overflow-hidden rounded-lg border border-slate-200 focus-within:border-emerald-500">
                                <span className="border-r border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-500">
                                  ₹
                                </span>

                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={customShares[member._id] || ""}
                                  onChange={(e) =>
                                    handleCustomShareChange(
                                      member._id,
                                      e.target.value,
                                    )
                                  }
                                  placeholder="0.00"
                                  className="w-full min-w-0 px-2 text-sm outline-none"
                                />
                              </div>
                            </div>
                          ))}
                      </div>
                    )}

                    {errors.customShares && (
                      <p className="mt-3 text-xs text-red-500">
                        {errors.customShares}
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* ACTIONS */}
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Link
                  href={billDetailsUrl}
                  className="flex items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <RestartAltIcon
                        className="animate-spin"
                        fontSize="small"
                      />
                      Updating expense...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </form>
          )}

          {/* FOOTER */}
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            Split Your Bill
            <span>·</span>
            Expense management made simple
          </div>
        </div>
      </main>
    </div>
  );
}

export default EditExpense;
