
import React, { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Link from "next/link";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { setUserState } from "@/store/features/userSlice";
import { REGISTER } from "@/utils/Paths/paths";
import { LOGIN, LOGOUT } from "@/utils/Apis/api";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Message from "./components/Message";

function Login() {
  const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

  const userState = useAppSelector((state) => state.user.userState);

  const router = useRouter();
  const dispatch = useAppDispatch();

  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "" });

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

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

  const loginUser = async (e: any) => {
    e.preventDefault();

    setEmailError("");
    setPasswordError("");
    setMessage({ text: "", type: "" });

    let hasError = false;

    if (!email) {
      setEmailError("Email is required.");
      hasError = true;
    }

    if (!password) {
      setPasswordError("Password is required.");
      hasError = true;
    }

    if (hasError) return;

    setIsLoading(true);

    try {
      const res = await fetch(`${BASE_URL}/${LOGIN}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      const data = await res.json();

      if (res.status !== 200) {
        setMessage({ text: data.error, type: "error" });
        const error = new Error(data.error);
        throw error;
      }

      dispatch(setUserState(data));
      router.push(`/${data.name}`);
    } catch (error) {}

    setIsLoading(false);

    setTimeout(() => {
      setMessage({ text: "", type: "" });
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-[#f6faf7] flex items-center justify-center p-4 sm:p-6 relative">

      {message.text && message.type && (
        <Message text={message.text} type={message.type} />
      )}

      <div className="w-full max-w-[1050px] min-h-[600px] bg-white rounded-3xl shadow-[0_15px_60px_rgba(0,0,0,0.06)] border border-gray-100 overflow-hidden grid grid-cols-1 md:grid-cols-2">

        {/* Left Branding Section */}
        <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 p-10 lg:p-14 text-white relative overflow-hidden">

          {/* Decorative Elements */}
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/5" />
          <div className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-white/5" />
          <div className="absolute top-1/2 right-10 w-40 h-40 rounded-full border border-white/10" />

          <div className="relative z-10">

            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-2xl font-bold">
                S
              </div>

              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  Split Your Bill
                </h2>
                <p className="text-xs text-emerald-100">
                  Smart expense management
                </p>
              </div>

            </div>

          </div>

          <div className="relative z-10">

            <div className="w-14 h-1 rounded-full bg-emerald-300 mb-7" />

            <h1 className="text-4xl lg:text-5xl font-bold leading-tight tracking-tight">
              Split expenses.
              <br />
              Not friendships.
            </h1>

            <p className="text-emerald-100 text-sm lg:text-base leading-7 mt-6 max-w-[340px]">
              Keep track of shared expenses, manage contributions, and make
              settling bills easier with everyone.
            </p>

            <div className="mt-10 space-y-4">

              <div className="flex items-center gap-3 text-sm text-emerald-50">
                <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center text-xs">
                  ✓
                </span>
                Manage shared expenses effortlessly
              </div>

              <div className="flex items-center gap-3 text-sm text-emerald-50">
                <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center text-xs">
                  ✓
                </span>
                {"Keep everyone's contributions organized"}
              </div>

              <div className="flex items-center gap-3 text-sm text-emerald-50">
                <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center text-xs">
                  ✓
                </span>
                Make bill settlement simple
              </div>

            </div>

          </div>

          <div className="relative z-10 text-xs text-emerald-100/70">
            © {new Date().getFullYear()} Split Your Bill
          </div>

        </div>

        {/* Right Login Section */}
        <div className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">

          <div className="w-full max-w-[390px]">

            {/* Mobile Branding */}
            <div className="flex md:hidden items-center justify-center gap-3 mb-10">

              <div className="w-10 h-10 rounded-xl bg-emerald-700 flex items-center justify-center text-white text-xl font-bold">
                S
              </div>

              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Split Your Bill
                </h2>
                <p className="text-xs text-gray-500">
                  Smart expense management
                </p>
              </div>

            </div>

            <div className="mb-9">

              <p className="text-sm font-semibold text-emerald-700 mb-3">
                WELCOME BACK
              </p>

              <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
                Sign in to your account
              </h1>

              <p className="text-sm text-gray-500 mt-3 leading-6">
                Enter your credentials to access your bills and manage
                your shared expenses.
              </p>

            </div>

            {/* Login Form */}
            <form onSubmit={loginUser} className="space-y-6">

              {/* Email */}
              <div>

                <label
                  htmlFor="email"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Email address
                </label>

                <div className={`flex items-center h-12 rounded-xl border transition-all focus-within:ring-4 focus-within:ring-emerald-50 focus-within:border-emerald-500 ${
                  emailError ? "border-red-400" : "border-gray-200"
                }`}>

                  <div className="pl-4 text-gray-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>
                  </div>

                  <input
                    type="email"
                    name="email"
                    id="email"
                    value={email}
                    placeholder="Enter your email"
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-full px-3 text-sm text-gray-800 outline-none bg-transparent placeholder:text-gray-400"
                  />

                </div>

                {emailError && (
                  <p className="text-red-500 text-xs mt-2">
                    {emailError}
                  </p>
                )}

              </div>

              {/* Password */}
              <div>

                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-gray-700 mb-2"
                >
                  Password
                </label>

                <div className={`flex items-center h-12 rounded-xl border transition-all focus-within:ring-4 focus-within:ring-emerald-50 focus-within:border-emerald-500 ${
                  passwordError ? "border-red-400" : "border-gray-200"
                }`}>

                  <div className="pl-4 text-gray-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="4" y="10" width="16" height="11" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                  </div>

                  <input
                    type={!visible ? "password" : "text"}
                    name="password"
                    id="password"
                    value={password}
                    placeholder="Enter your password"
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-full px-3 text-sm text-gray-800 outline-none bg-transparent placeholder:text-gray-400"
                  />

                  <button
                    type="button"
                    onClick={() => setVisible(!visible)}
                    className="px-4 text-gray-400 hover:text-emerald-700 transition-colors"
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
                  <p className="text-red-500 text-xs mt-2">
                    {passwordError}
                  </p>
                )}

              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 mt-2 flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-400 text-white text-sm font-semibold shadow-md shadow-emerald-100 transition-all duration-200"
              >

                {isLoading ? (
                  <>
                    <RestartAltIcon className="animate-spin" fontSize="small" />
                    Signing in...
                  </>
                ) : (
                  "Sign in"
                )}

              </button>

            </form>

            {/* Register Link */}
            <div className="mt-8 text-center">

              <p className="text-sm text-gray-500">
                {"Don't have an account?"}{" "}
                <Link
                  href={REGISTER}
                  className="font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
                >
                  Create an account
                </Link>
              </p>

            </div>

            <div className="mt-10 text-center text-xs text-gray-400">
              Securely manage your shared expenses.
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Login;
