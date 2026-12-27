import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { LOGIN } from "@/utils/Paths/paths";
import { ADD_AMOUNT, GET_SINGLE_BILL } from "@/utils/Apis/api";
import CloseIcon from "@mui/icons-material/Close";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Message from "@/pages/components/Message";

function Addexpenses() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const router = useRouter();
  const { username, billname, id } = router.query;

  const [selectedMember, setSelectedMember] = useState("");
  const [inputAmount, setInputAmount] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [billData, setBillData] = useState<any>();
  const [message, setMessage] = useState({ text: "", type: "" });
  const [selectedMemberError, setSelectedMemberError] = useState("");
  const [inputAmountError, setInputAmountError] = useState("");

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

  const addAmount = async () => {
    setSelectedMemberError("");
    setInputAmountError("");
    setMessage({ text: "", type: "" });

    let hasError = false;

    if (!selectedMember) {
      setSelectedMemberError("Member is required.");
      hasError = true;
    }

    if (!inputAmount) {
      setInputAmountError("Amount is required.");
      hasError = true;
    }

    if (!/^\d*$/.test(inputAmount)) {
      setInputAmount("");
      setInputAmountError("Enter the number.");
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);

    try {
      const res = await fetch(`${BASE_URL}/${ADD_AMOUNT}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          selectedMember,
          inputAmount,
        }),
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
      setSelectedMember("");
      setInputAmount("");
      router.push(`/${username}/${billname}/${id}`);
    } catch (error) {}

    setIsLoading(false);
    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 2000);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-y-auto bg-slate-50 px-4 py-10 sm:px-6">
      {message.text && message.type && (
        <Message text={message.text} type={message.type} />
      )}

      <div className="w-full max-w-[480px]">

        {/* Back Navigation */}
        <Link
          href={`/${username}/${billname}/${id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-emerald-700 transition-colors mb-5"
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
                  Add expenses
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  {"Record a member's spending"}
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
            <div className="mb-7 rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Bill
              </p>
              <p className="mt-1 truncate text-base font-bold text-slate-800">
                {billData?.title || "Loading bill..."}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Select who made the expense and enter the amount.
              </p>
            </div>

            <div className="space-y-6">
              {/* Member selection */}
              <div>
                <label
                  htmlFor="member"
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  Select member
                  <span className="ml-1 text-rose-500">*</span>
                </label>

                <select
                  id="member"
                  name="member"
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition hover:border-slate-300 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                >
                  <option value="">Select a member</option>

                  {billData?.members.map((member: any, index: number) => (
                    <option key={index} value={member._id}>
                      {member.name}
                    </option>
                  ))}
                </select>

                {selectedMemberError && (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {selectedMemberError}
                  </p>
                )}
              </div>

              {/* Amount */}
              <div>
                <label
                  htmlFor="spend"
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
                    id="spend"
                    name="spend"
                    value={inputAmount}
                    placeholder="Enter amount"
                    className="w-full bg-transparent py-3.5 text-base font-semibold text-slate-800 outline-none placeholder:text-sm placeholder:font-normal placeholder:text-slate-400"
                    onChange={(e) => setInputAmount(e.target.value)}
                  />
                </div>

                {inputAmountError && (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {inputAmountError}
                  </p>
                )}
              </div>

              {/* Submit */}
              <button
                type="button"
                disabled={isLoading}
                onClick={addAmount}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <RestartAltIcon className="animate-spin" fontSize="small" />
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

            <p className="mt-5 text-center text-xs leading-5 text-slate-400">
              {"The expense will be added to the selected member's total spending."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Addexpenses;
