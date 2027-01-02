import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";

import { LOGIN } from "@/utils/Paths/paths";
import { CREATE_EXPENSE, GET_SINGLE_BILL } from "@/utils/Apis/api";
import { EXPENSE_CATEGORIES } from "@/utils/Constants/expenseCategories";

import CloseIcon from "@mui/icons-material/Close";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Message from "@/pages/components/Message";

type Member = {
  _id: string;
  name: string;
};

type SplitType = "equal" | "custom";

function Addexpenses() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const router = useRouter();
  const { username, billname, id } = router.query;

  const [billData, setBillData] = useState<any>(null);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Other");
  const [paidBy, setPaidBy] = useState("");
  const [participantIds, setParticipantIds] = useState<string[]>([]);
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
  const [expenseDate, setExpenseDate] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isBillLoading, setIsBillLoading] = useState(true);

  const [message, setMessage] = useState({
    text: "",
    type: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Convert current date to datetime-local input format.
  const getCurrentLocalDateTime = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;

    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
  };

  // Fetch bill details.
  useEffect(() => {
    if (!router.isReady || !id || !BASE_URL) return;

    const getSingleBill = async () => {
      try {
        setIsBillLoading(true);

        const res = await fetch(`${BASE_URL}/${id}/${GET_SINGLE_BILL}`, {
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
          throw new Error(data.error || "Unable to fetch bill.");
        }

        setBillData(data);
      } catch (error: any) {
        setMessage({
          text: error.message || "Something went wrong.",
          type: "error",
        });
      } finally {
        setIsBillLoading(false);
      }
    };

    getSingleBill();
  }, [router, router.isReady, id, BASE_URL]);

  // Initialize expense date.
  useEffect(() => {
    setExpenseDate(getCurrentLocalDateTime());
  }, []);

  // Handle participant selection.
  const handleParticipantChange = (memberId: string) => {
    setParticipantIds((prev) => {
      if (prev.includes(memberId)) {
        const updated = prev.filter((id) => id !== memberId);

        setCustomShares((shares) => {
          const updatedShares = { ...shares };
          delete updatedShares[memberId];
          return updatedShares;
        });

        return updated;
      }

      setCustomShares((shares) => ({
        ...shares,
        [memberId]: shares[memberId] || "",
      }));

      return [...prev, memberId];
    });
  };

  // Handle custom share input.
  const handleCustomShareChange = (memberId: string, value: string) => {
    setCustomShares((prev) => ({
      ...prev,
      [memberId]: value,
    }));
  };

  // Convert rupees to paise safely.
  const toPaise = (value: string): number | null => {
    if (!/^\d+(\.\d{1,2})?$/.test(value.trim())) {
      return null;
    }

    const paise = Math.round(Number(value) * 100);

    if (!Number.isSafeInteger(paise) || paise <= 0) {
      return null;
    }

    return paise;
  };

  // Submit expense.
  const addExpense = async () => {
    setErrors({});
    setMessage({ text: "", type: "" });

    const newErrors: Record<string, string> = {};

    if (!description.trim()) {
      newErrors.description = "Expense description is required.";
    }

    if (
      !EXPENSE_CATEGORIES.includes(
        category as (typeof EXPENSE_CATEGORIES)[number],
      )
    ) {
      newErrors.category = "Please select a valid expense category.";
    }

    const amountPaise = toPaise(amount);

    if (!amount.trim()) {
      newErrors.amount = "Expense amount is required.";
    } else if (amountPaise === null) {
      newErrors.amount = "Enter a valid amount with up to 2 decimal places.";
    }

    if (!paidBy) {
      newErrors.paidBy = "Please select who paid.";
    }

    if (participantIds.length === 0) {
      newErrors.participants = "Select at least one participant.";
    }

    if (!expenseDate || Number.isNaN(new Date(expenseDate).getTime())) {
      newErrors.expenseDate = "Please select a valid expense date.";
    }

    let customSharesPayload: {
      memberId: string;
      amount: string;
    }[] = [];

    if (
      splitType === "custom" &&
      participantIds.length > 0 &&
      amountPaise !== null
    ) {
      let totalCustomShares = 0;
      let customSharesValid = true;

      customSharesPayload = participantIds.map((memberId) => {
        const share = customShares[memberId] || "";
        const sharePaise = toPaise(share);

        if (sharePaise === null) {
          customSharesValid = false;
        } else {
          totalCustomShares += sharePaise;
        }

        return {
          memberId,
          amount: share,
        };
      });

      if (!customSharesValid) {
        newErrors.customShares = "Enter a valid share for every participant.";
      } else if (totalCustomShares !== amountPaise) {
        newErrors.customShares =
          "The total of custom shares must equal the expense amount.";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);

    try {
      const payload: any = {
        description: description.trim(),
        category,
        amount: (amountPaise! / 100).toFixed(2),
        paidBy,
        participantIds,
        splitType,
        expenseDate: new Date(expenseDate).toISOString(),
      };

      if (splitType === "custom") {
        payload.customShares = customSharesPayload;
      }

      const res = await fetch(`${BASE_URL}/${CREATE_EXPENSE}/${id}`, {
        method: "POST",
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
        throw new Error(data.error || data.message || "Unable to add expense.");
      }

      setMessage({
        text: "Expense added successfully!",
        type: "success",
      });

      router.push(`/${username}/${billname}/${id}`);
    } catch (error: any) {
      setMessage({
        text: error.message || "Something went wrong.",
        type: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const members: Member[] = billData?.members || [];

  const amountPaise = toPaise(amount);

  const customTotalPaise = participantIds.reduce((total, memberId) => {
    const sharePaise = toPaise(customShares[memberId] || "");
    return total + (sharePaise || 0);
  }, 0);

  const formatRupees = (paise: number) => `₹${(paise / 100).toFixed(2)}`;

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-slate-50 px-4 py-10 sm:px-6">
      {message.text && message.type && (
        <Message text={message.text} type={message.type} />
      )}

      <div className="w-full max-w-[480px]">
        {/* Back Navigation */}
        <Link
          href={`/${username}/${billname}/${id}`}
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-emerald-700"
        >
          <span className="text-lg">←</span>
          Back to bill
        </Link>

        {/* Main Card */}
        <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <span className="text-xl font-bold">+</span>
              </div>

              <div>
                <h1 className="text-lg font-bold text-slate-800">
                  Add expense
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  Record a shared expense
                </p>
              </div>
            </div>

            <Link
              href={`/${username}/${billname}/${id}`}
              aria-label="Close and return to bill"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <CloseIcon fontSize="small" />
            </Link>
          </div>

          {/* Form */}
          <div className="p-5 sm:p-7">
            {/* Bill Information */}
            <div className="mb-7 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Bill
              </p>

              <p className="mt-1 truncate text-base font-bold text-slate-800">
                {isBillLoading
                  ? "Loading bill..."
                  : billData?.title || "Bill unavailable"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Add a transaction and choose how it should be shared.
              </p>
            </div>

            {isBillLoading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Loading members...
              </p>
            ) : (
              <div className="space-y-6">
                {/* Description */}
                <div>
                  <label
                    htmlFor="description"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Expense description
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <input
                    id="description"
                    type="text"
                    value={description}
                    maxLength={150}
                    placeholder="e.g. Dinner, Hotel booking, Groceries"
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />

                  {errors.description && (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.description}
                    </p>
                  )}
                </div>

                {/* Expense Category */}
                <div>
                  <label
                    htmlFor="category"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Expense category
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    {EXPENSE_CATEGORIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  {errors.category && (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.category}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-slate-400">
                    Choose a category that best describes this expense.
                  </p>
                </div>

                {/* Amount */}
                <div>
                  <label
                    htmlFor="amount"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Expense amount
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10">
                    <span className="mr-3 text-lg font-semibold text-slate-400">
                      ₹
                    </span>

                    <input
                      type="number"
                      id="amount"
                      min="0.01"
                      step="0.01"
                      value={amount}
                      placeholder="Enter amount"
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-transparent py-3.5 text-base font-semibold text-slate-800 outline-none placeholder:text-sm placeholder:font-normal placeholder:text-slate-400"
                    />
                  </div>

                  {errors.amount && (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.amount}
                    </p>
                  )}
                </div>

                {/* Expense Date */}
                <div>
                  <label
                    htmlFor="expenseDate"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Expense date and time
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <input
                    type="datetime-local"
                    id="expenseDate"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  />

                  {errors.expenseDate && (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.expenseDate}
                    </p>
                  )}
                </div>

                {/* Paid By */}
                <div>
                  <label
                    htmlFor="paidBy"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Paid by
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <select
                    id="paidBy"
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                  >
                    <option value="">Select who paid</option>

                    {members.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                  </select>

                  {errors.paidBy && (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.paidBy}
                    </p>
                  )}
                </div>

                {/* Participants */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Shared between
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    {members.map((member) => (
                      <label
                        key={member._id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-2 transition hover:bg-white"
                      >
                        <input
                          type="checkbox"
                          checked={participantIds.includes(member._id)}
                          onChange={() => handleParticipantChange(member._id)}
                          className="h-4 w-4 accent-emerald-600"
                        />

                        <span className="text-sm font-medium text-slate-700">
                          {member.name}
                        </span>
                      </label>
                    ))}
                  </div>

                  {errors.participants && (
                    <p className="mt-2 text-xs font-medium text-rose-600">
                      {errors.participants}
                    </p>
                  )}

                  <p className="mt-2 text-xs text-slate-400">
                    Select the members who should share this expense.
                  </p>
                </div>

                {/* Split Type */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Split type
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSplitType("equal")}
                      className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                        splitType === "equal"
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      Equal split
                    </button>

                    <button
                      type="button"
                      onClick={() => setSplitType("custom")}
                      className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                        splitType === "custom"
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      Custom split
                    </button>
                  </div>
                </div>

                {/* Equal Split Preview */}
                {splitType === "equal" &&
                  participantIds.length > 0 &&
                  amountPaise !== null && (
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
                      <p className="mb-3 text-sm font-semibold text-emerald-800">
                        Equal split preview
                      </p>

                      {(() => {
                        const baseShare = Math.floor(
                          amountPaise / participantIds.length,
                        );
                        const remainder = amountPaise % participantIds.length;

                        return participantIds.map((memberId, index) => {
                          const member = members.find(
                            (item) => item._id === memberId,
                          );

                          const share = baseShare + (index < remainder ? 1 : 0);

                          return (
                            <div
                              key={memberId}
                              className="flex justify-between py-1 text-sm text-slate-700"
                            >
                              <span>{member?.name}</span>
                              <span className="font-semibold">
                                {formatRupees(share)}
                              </span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  )}

                {/* Custom Split */}
                {splitType === "custom" && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="mb-3 text-sm font-semibold text-slate-700">
                      {"Enter each participant's share"}
                    </p>

                    {participantIds.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Select participants first.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {participantIds.map((memberId) => {
                          const member = members.find(
                            (item) => item._id === memberId,
                          );

                          return (
                            <div key={memberId}>
                              <label
                                htmlFor={`share-${memberId}`}
                                className="mb-1 block text-xs font-medium text-slate-600"
                              >
                                {member?.name}
                              </label>

                              <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3">
                                <span className="mr-2 text-slate-400">₹</span>

                                <input
                                  id={`share-${memberId}`}
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  value={customShares[memberId] || ""}
                                  placeholder="Enter share"
                                  onChange={(e) =>
                                    handleCustomShareChange(
                                      memberId,
                                      e.target.value,
                                    )
                                  }
                                  className="w-full bg-transparent py-2.5 text-sm outline-none"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-4 flex justify-between border-t border-slate-200 pt-3 text-sm">
                      <span className="font-medium text-slate-600">
                        Total shares
                      </span>

                      <span className="font-bold text-slate-800">
                        {formatRupees(customTotalPaise)}
                      </span>
                    </div>

                    {amountPaise !== null && (
                      <p
                        className={`mt-2 text-xs font-medium ${
                          customTotalPaise === amountPaise
                            ? "text-emerald-600"
                            : "text-rose-600"
                        }`}
                      >
                        {customTotalPaise === amountPaise
                          ? "Shares match the expense amount."
                          : `Remaining: ${formatRupees(
                              amountPaise - customTotalPaise,
                            )}`}
                      </p>
                    )}

                    {errors.customShares && (
                      <p className="mt-2 text-xs font-medium text-rose-600">
                        {errors.customShares}
                      </p>
                    )}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="button"
                  disabled={isLoading || isBillLoading || members.length === 0}
                  onClick={addExpense}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isLoading ? (
                    <>
                      <RestartAltIcon
                        className="animate-spin"
                        fontSize="small"
                      />
                      Adding expense...
                    </>
                  ) : (
                    <>
                      <span className="text-lg leading-none">+</span>
                      Add expense
                    </>
                  )}
                </button>
              </div>
            )}

            <p className="mt-5 text-center text-xs leading-5 text-slate-400">
              Each expense is recorded separately in the transaction history.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Addexpenses;
