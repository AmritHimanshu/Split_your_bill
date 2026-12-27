
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { setUserState } from "@/store/features/userSlice";
import { LOGOUT, REGISTER } from "@/utils/Apis/api";
import { LOGIN } from "@/utils/Paths/paths";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Message from "./components/Message";

function Register() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const userState = useAppSelector((state) => state.user.userState);

  const router = useRouter();
  const dispatch = useAppDispatch();

  useEffect(() => {
    const logOut = async () => {
      try {
        const res = await fetch(`${BASE_URL}/${LOGOUT}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        dispatch(setUserState(null));
      } catch (error) {
        console.log(error);
      }
    };

    if (userState) logOut();
  }, [BASE_URL, dispatch, userState]);

  const [visible, setVisible] = useState(false);
  const [cvisible, setCVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const [inputData, setInputData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    cpassword: "",
  });

  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [cpasswordError, setCPasswordError] = useState("");

  const handleOnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setInputData({ ...inputData, [name]: value });
  };

  const registerUser = async (e: any) => {
    e.preventDefault();

    setNameError("");
    setEmailError("");
    setPhoneError("");
    setPasswordError("");
    setCPasswordError("");
    setMessage({ text: "", type: "" });

    let hasError = false;

    const regex = /^[0-9]+$/;

    const { name, email, phone, password, cpassword } = inputData;

    if (!name) {
      setNameError("Name is required.");
      hasError = true;
    }

    if (!email) {
      setEmailError("Email is required.");
      hasError = true;
    }

    if (!phone) {
      setPhoneError("Phone is required.");
      hasError = true;
    }

    if (!password) {
      setPasswordError("Password is required.");
      hasError = true;
    }

    if (!cpassword) {
      setCPasswordError("Confirm Password is required.");
      hasError = true;
    }

    if (!regex.test(phone)) {
      setPhoneError("Invalid Phone number");
      hasError = true;
    }

    if (password.length < 6) {
      setPasswordError("Length of password must be of atleast 6");
      hasError = true;
    }

    if (password !== cpassword) {
      setPasswordError("Password doesn't match");
      setCPasswordError("Password doesn't match");
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);

    try {
      const res = await fetch(`${BASE_URL}/${REGISTER}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          cpassword,
        }),
      });

      const data = await res.json();

      if (res.status !== 200) {
        setMessage({ text: data.error, type: "error" });
        const error = new Error(data.error);
        throw error;
      }

      setMessage({ text: data.message, type: "success" });
      router.push(LOGIN);
    } catch (error) {}

    setIsLoading(false);

    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 2000);
  };

  const inputClass =
    "w-full bg-transparent py-2.5 text-sm text-slate-800 outline-none placeholder:text-slate-400";

  const labelClass =
    "block text-sm font-medium text-slate-700 mb-2";

  const fieldClass =
    "rounded-xl border border-slate-200 bg-slate-50 px-4 transition focus-within:border-emerald-500 focus-within:bg-white focus-within:ring-4 focus-within:ring-emerald-500/10";

  return (
    <div className="min-h-screen w-full bg-[#f4f7f5] flex items-center justify-center p-4 sm:p-6 relative">
      {message.text && message.type && (
        <Message text={message.text} type={message.type} />
      )}

      <div className="w-full max-w-5xl min-h-[650px] overflow-hidden rounded-3xl bg-white shadow-[0_20px_70px_-25px_rgba(15,23,42,0.18)] grid grid-cols-1 lg:grid-cols-2">
        {/* Left branding section */}
        <div className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#059669] p-10 xl:p-12 text-white relative overflow-hidden">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-xl font-bold">
                S
              </div>
              <span className="text-xl font-semibold tracking-tight">
                Split Your Bill
              </span>
            </div>

            <div className="mt-20">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-200">
                Get started
              </p>

              <h1 className="mt-5 text-4xl xl:text-5xl font-bold leading-tight tracking-tight">
                Make every
                <br />
                expense easier.
              </h1>

              <p className="mt-6 max-w-sm text-base leading-7 text-emerald-50/80">
                Create your account and start managing shared expenses
                without the confusion of who owes whom.
              </p>
            </div>

            <div className="mt-12 space-y-5">
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                  >
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium">Manage group expenses</p>
                  <p className="text-sm text-emerald-100/70">
                    {"Keep everyone's contributions organized."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                  >
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium">Track every payment</p>
                  <p className="text-sm text-emerald-100/70">
                    Know exactly how expenses are divided.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    className="h-5 w-5"
                  >
                    <path d="M5 12.5 9 16l10-10" />
                    <circle cx="12" cy="12" r="10" />
                  </svg>
                </div>
                <div>
                  <p className="font-medium">Settle up with ease</p>
                  <p className="text-sm text-emerald-100/70">
                    Make shared spending simpler.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-emerald-100/60">
            Simple expense management for everyone.
          </p>
        </div>

        {/* Registration form */}
        <div className="flex flex-col justify-center px-6 py-9 sm:px-10 lg:px-12 xl:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8">
              <div className="lg:hidden flex items-center gap-3 mb-8">
                <div className="h-10 w-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white text-lg font-bold">
                  S
                </div>
                <span className="text-lg font-bold text-slate-800">
                  Split Your Bill
                </span>
              </div>

              <p className="text-sm font-semibold text-emerald-600">
                CREATE AN ACCOUNT
              </p>

              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                Join us today
              </h2>

              <p className="mt-2 text-sm leading-6 text-slate-500">
                Enter your details to create your account.
              </p>
            </div>

            <form onSubmit={registerUser} className="space-y-4">
              {/* Name */}
              <div>
                <label htmlFor="name" className={labelClass}>
                  Full Name
                </label>
                <div className={fieldClass}>
                  <input
                    type="text"
                    name="name"
                    id="name"
                    value={inputData.name}
                    placeholder="Enter your name"
                    className={inputClass}
                    onChange={handleOnChange}
                  />
                </div>
                {nameError && (
                  <p className="mt-1.5 text-xs text-red-600">{nameError}</p>
                )}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className={labelClass}>
                  Email Address
                </label>
                <div className={fieldClass}>
                  <input
                    type="email"
                    name="email"
                    id="email"
                    value={inputData.email}
                    placeholder="Enter your email"
                    className={inputClass}
                    onChange={handleOnChange}
                  />
                </div>
                {emailError && (
                  <p className="mt-1.5 text-xs text-red-600">{emailError}</p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label htmlFor="phone" className={labelClass}>
                  Phone Number
                </label>
                <div className={fieldClass}>
                  <input
                    type="text"
                    name="phone"
                    id="phone"
                    value={inputData.phone}
                    placeholder="Enter your phone number"
                    className={inputClass}
                    onChange={handleOnChange}
                  />
                </div>
                {phoneError && (
                  <p className="mt-1.5 text-xs text-red-600">{phoneError}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <div className={`${fieldClass} flex items-center`}>
                  <input
                    type={visible ? "text" : "password"}
                    name="password"
                    id="password"
                    value={inputData.password}
                    placeholder="Create a password"
                    className={inputClass}
                    onChange={handleOnChange}
                  />
                  <button
                    type="button"
                    onClick={() => setVisible(!visible)}
                    className="ml-2 text-slate-400 hover:text-emerald-600 transition"
                    aria-label={visible ? "Hide password" : "Show password"}
                  >
                    {visible ? (
                      <VisibilityIcon fontSize="small" />
                    ) : (
                      <VisibilityOffIcon fontSize="small" />
                    )}
                  </button>
                </div>
                {passwordError && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {passwordError}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="cpassword" className={labelClass}>
                  Confirm Password
                </label>
                <div className={`${fieldClass} flex items-center`}>
                  <input
                    type={cvisible ? "text" : "password"}
                    name="cpassword"
                    id="cpassword"
                    value={inputData.cpassword}
                    placeholder="Re-enter your password"
                    className={inputClass}
                    onChange={handleOnChange}
                  />
                  <button
                    type="button"
                    onClick={() => setCVisible(!cvisible)}
                    className="ml-2 text-slate-400 hover:text-emerald-600 transition"
                    aria-label={
                      cvisible ? "Hide confirm password" : "Show confirm password"
                    }
                  >
                    {cvisible ? (
                      <VisibilityIcon fontSize="small" />
                    ) : (
                      <VisibilityOffIcon fontSize="small" />
                    )}
                  </button>
                </div>
                {cpasswordError && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {cpasswordError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 hover:shadow-emerald-700/25 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <RestartAltIcon className="animate-spin" fontSize="small" />
                    Creating account...
                  </>
                ) : (
                  "Create Account"
                )}
              </button>
            </form>

            <div className="mt-7 text-center text-sm text-slate-500">
              Already have an account?
              <Link
                href={LOGIN}
                className="ml-1.5 font-semibold text-emerald-600 hover:text-emerald-700 transition"
              >
                Login here
              </Link>
            </div>

            <p className="mt-8 text-center text-xs text-slate-400">
              By creating an account, you can start managing your shared
              expenses in one place.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
