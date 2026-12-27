
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { LOGIN } from "@/utils/Paths/paths";
import { GET_SINGLE_BILL, SUBTRACT_AMOUNT } from "@/utils/Apis/api";
import CloseIcon from "@mui/icons-material/Close";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Message from "@/pages/components/Message";

function Subtractexpenses() {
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

  useEffect(() => {
    {
      id && getSingleBill();
    }
  }, [id]);

  const subAmount = async () => {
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
      const res = await fetch(`${BASE_URL}/${SUBTRACT_AMOUNT}/${id}`, {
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
      setInputAmount("");
      router.push(`/${username}/${billname}/${id}`);
    } catch (error) {}

    setIsLoading(false);

    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#f6faf7] flex items-center justify-center px-4 py-10 relative">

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
        <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_8px_35px_rgba(0,0,0,0.05)] overflow-hidden">

          {/* Header */}
          <div className="px-6 sm:px-8 pt-7 pb-6">

            <div className="flex items-start justify-between">

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 text-lg font-bold">
                    −
                  </div>

                  <span className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                    Expense adjustment
                  </span>
                </div>

                <h1 className="text-2xl font-bold text-gray-900">
                  Subtract Expenses
                </h1>

                <p className="text-sm text-gray-500 mt-2">
                  Record a payment or amount that should be deducted from a member's expenses.
                </p>
              </div>

              <Link
                href={`/${username}/${billname}/${id}`}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
              >
                <CloseIcon fontSize="small" />
              </Link>

            </div>

          </div>

          <div className="border-t border-gray-100" />

          {/* Bill Information */}
          <div className="px-6 sm:px-8 py-5 bg-gray-50/70">

            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
              Current bill
            </p>

            <h2 className="text-base font-semibold text-gray-800 mt-1">
              {billData?.title || "Loading bill..."}
            </h2>

            {billData?.date && (
              <p className="text-xs text-gray-500 mt-1">
                {new Date(billData.date).toLocaleDateString(undefined, {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            )}

          </div>

          {/* Form */}
          <div className="px-6 sm:px-8 py-7 space-y-6">

            {/* Member Selection */}
            <div>

              <label
                htmlFor="selectMember"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Select member
              </label>

              <select
                name="selectMember"
                id="selectMember"
                value={selectedMember}
                onChange={(e) => setSelectedMember(e.target.value)}
                className={`w-full h-12 px-4 rounded-xl border bg-white text-sm text-gray-700 outline-none transition-all focus:ring-4 focus:ring-emerald-50 focus:border-emerald-500 ${
                  selectedMemberError
                    ? "border-red-400"
                    : "border-gray-200"
                }`}
              >
                <option value="">Choose a member</option>

                {billData?.members.map((member: any, index: number) => (
                  <option key={index} value={member._id}>
                    {member.name}
                  </option>
                ))}
              </select>

              {selectedMemberError && (
                <p className="text-red-500 text-xs mt-2">
                  {selectedMemberError}
                </p>
              )}

            </div>

            {/* Amount Input */}
            <div>

              <label
                htmlFor="spend"
                className="block text-sm font-semibold text-gray-700 mb-2"
              >
                Amount to subtract
              </label>

              <div
                className={`flex items-center h-12 border rounded-xl overflow-hidden transition-all focus-within:ring-4 focus-within:ring-emerald-50 focus-within:border-emerald-500 ${
                  inputAmountError
                    ? "border-red-400"
                    : "border-gray-200"
                }`}
              >

                <div className="h-full px-4 flex items-center justify-center bg-gray-50 border-r border-gray-200 text-gray-500 font-semibold">
                  ₹
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  id="spend"
                  name="spend"
                  value={inputAmount}
                  placeholder="Enter amount"
                  onChange={(e) => setInputAmount(e.target.value)}
                  className="w-full h-full px-4 text-sm text-gray-800 outline-none placeholder:text-gray-400"
                />

              </div>

              {inputAmountError && (
                <p className="text-red-500 text-xs mt-2">
                  {inputAmountError}
                </p>
              )}

            </div>

            {/* Information */}
            <div className="flex gap-3 p-4 rounded-xl bg-amber-50 border border-amber-100">

              <div className="text-amber-600 text-lg">ⓘ</div>

              <p className="text-xs leading-5 text-amber-800">
                This amount will be subtracted from the selected member's recorded expenses.
              </p>

            </div>

            {/* Submit Button */}
            <button
              type="button"
              disabled={isLoading}
              onClick={subAmount}
              className="w-full h-12 flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white text-sm font-semibold shadow-sm shadow-emerald-100 transition-all duration-200"
            >

              {isLoading ? (
                <>
                  <RestartAltIcon className="animate-spin" fontSize="small" />
                  Subtracting...
                </>
              ) : (
                <>
                  <span className="text-lg leading-none">−</span>
                  Subtract Expense
                </>
              )}

            </button>

            <p className="text-center text-xs text-gray-400">
              You can review the updated bill after submitting.
            </p>

          </div>

        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Split Your Bill · Manage expenses effortlessly
        </p>

      </div>

    </div>
  );
}

export default Subtractexpenses;
