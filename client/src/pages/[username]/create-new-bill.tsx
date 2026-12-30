
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { useAppSelector } from "@/store/store";
import { LOGIN } from "@/utils/Paths/paths";
import DeleteIcon from "@mui/icons-material/Delete";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Sidebar from "../components/Sidebar";
import Message from "../components/Message";

function AddNewBill() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const userState = useAppSelector((state) => state.user.userState);
  const router = useRouter();
  const { username } = router.query;

  const [title, setTitle] = useState("");
  const [noOfInputs, setNoOfInputs] = useState([
    { memberName: "" },
    { memberName: "" },
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  useEffect(() => {
    if (!userState) router.push(LOGIN);
  }, [router, userState]);

  const showMessage = (text: string, type: string) => {
    setMessage({ text, type });

    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 3000);
  };

  const handleDeleteInput = (index: number) => {
    const newArray = [...noOfInputs];
    newArray.splice(index, 1);
    setNoOfInputs(newArray);
  };

  const handleAddInput = () => {
    setNoOfInputs([...noOfInputs, { memberName: "" }]);
  };

  const handleOnChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    index: number
  ) => {
    const { value } = e.target;

    const onChangedValue = [...noOfInputs];
    onChangedValue[index].memberName = value;

    setNoOfInputs(onChangedValue);
  };

  const handleOnCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    let memberErrorFlag = false;

    setMessage({ text: "", type: "" });

    if (title === "") {
      showMessage("Enter the Title", "error");
      return;
    }

    noOfInputs.map((item, index) => {
      if (item.memberName === "") {
        showMessage(`Member ${index + 1} is empty`, "error");
        memberErrorFlag = true;
      }
    });

    if (memberErrorFlag) return;

    setIsLoading(true);

    const memberNames = noOfInputs.map((input) => input.memberName);

    try {
      const res = await fetch(`${BASE_URL}/create-new-bill`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          title,
          memberNames,
        }),
      });

      if (res.status === 401) {
        router.push("/login");
      }

      const data = await res.json();

      if (res.status === 206 || res.status === 400 || res.status === 503) {
        setIsLoading(false);
        showMessage(data.error, "error");
        return;
      }

      if (res.status === 200) {
        setIsLoading(false);
        showMessage("Bill created successfully!", "success");
        router.push(`/${username}/${data.title}/${data._id}`);
      }
    } catch (error) {
      console.log(error);
      setIsLoading(false);
      showMessage("Internal server error", "error");
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {message.text && message.type && (
        <Message text={message.text} type={message.type} />
      )}

      <Sidebar />

      <main className="flex-1 min-w-0 px-4 py-8 sm:px-6 lg:px-10 lg:py-10 overflow-y-auto">
        <div className="max-w-3xl mx-auto">
          {/* Page Heading */}
          <div className="mb-8">
            <p className="text-sm font-semibold text-emerald-600 mb-2">
              WORKSPACE
            </p>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Create a new bill
            </h1>

            <p className="mt-2 text-sm sm:text-base text-slate-500">
              Add a bill title and the people who will share the expenses.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_260px] gap-6 items-start">
            {/* Create Bill Form */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-7">
              <div className="mb-7">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="w-6 h-6"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8 4h8l4 4v12H4V4h4Zm0 0v5h8V4m-8 9h8m-8 4h5"
                    />
                  </svg>
                </div>

                <h2 className="text-lg font-bold text-slate-900">
                  Bill details
                </h2>

                <p className="text-sm text-slate-500 mt-1">
                  Give your bill a recognizable name.
                </p>
              </div>

              <form onSubmit={handleOnCreate} className="space-y-7">
                {/* Bill Title */}
                <div>
                  <label
                    htmlFor="title"
                    className="block text-sm font-semibold text-slate-700 mb-2"
                  >
                    Bill title
                  </label>

                  <input
                    id="title"
                    name="title"
                    type="text"
                    placeholder="e.g. Goa Trip, Dinner Party"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:bg-white"
                  />
                </div>

                {/* Members */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">
                        Members
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Add everyone participating in this bill.
                      </p>
                    </div>

                    <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full">
                      {noOfInputs.length} members
                    </span>
                  </div>

                  <div className="space-y-4">
                    {noOfInputs.map((item, index) => (
                      <div key={index}>
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 shrink-0 rounded-lg bg-slate-100 flex items-center justify-center text-sm font-bold text-slate-500">
                            {index + 1}
                          </div>

                          <div className="flex-1 min-w-0">
                            <input
                              id={`member${index + 1}`}
                              name={`member${index + 1}`}
                              type="text"
                              value={item.memberName}
                              placeholder={`Enter member ${index + 1} name`}
                              onChange={(e) => handleOnChange(e, index)}
                              className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 focus:bg-white"
                            />
                          </div>

                          {index >= 2 && (
                            <button
                              type="button"
                              onClick={() => handleDeleteInput(index)}
                              title="Remove member"
                              className="w-10 h-10 shrink-0 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                            >
                              <DeleteIcon fontSize="small" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddInput}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800 transition"
                  >
                    <AddCircleOutlineIcon fontSize="small" />
                    Add another member
                  </button>
                </div>

                {/* Submit */}
                <div className="pt-5 border-t border-slate-100">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 text-white text-sm font-bold shadow-sm shadow-emerald-600/20 hover:bg-emerald-700 transition disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {isLoading ? (
                      <>
                        <RestartAltIcon className="animate-spin" />
                        Creating bill...
                      </>
                    ) : (
                      "Create bill"
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Information Panel */}
            <aside className="space-y-4">
              <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-5">
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-emerald-600 mb-4">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="w-5 h-5"
                  >
                    <circle cx="12" cy="12" r="9" />
                    <path
                      strokeLinecap="round"
                      d="M12 11v5m0-8h.01"
                    />
                  </svg>
                </div>

                <h3 className="font-bold text-slate-900 text-sm">
                  Before you start
                </h3>

                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  Create a bill for a trip, dinner, or any shared expense.
                  Add the participants so you can start tracking payments.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5">
                <h3 className="font-bold text-slate-900 text-sm mb-4">
                  What happens next?
                </h3>

                <div className="space-y-4">
                  <div className="flex gap-3">
                    <span className="w-7 h-7 shrink-0 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-bold">
                      1
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Create your bill
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Set a title and add members.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="w-7 h-7 shrink-0 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-bold">
                      2
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Track expenses
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Record what everyone spends.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <span className="w-7 h-7 shrink-0 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-bold">
                      3
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Settle up
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        See how much everyone owes.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AddNewBill;
