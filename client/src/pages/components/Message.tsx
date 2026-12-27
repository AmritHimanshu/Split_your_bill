
import React from "react";

function Message({ text, type }: { text: string; type: string }) {
  const isError = type === "error";

  return (
    <div
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`fixed top-4 left-1/2 -translate-x-1/2 z-[99999]
        w-[calc(100%-2rem)] max-w-xl
        flex items-center gap-3
        px-4 py-3.5 sm:px-5
        rounded-xl border shadow-lg
        backdrop-blur-md
        animate-in fade-in slide-in-from-top-2 duration-200
        ${
          isError
            ? "bg-red-50/95 border-red-200 text-red-800"
            : "bg-emerald-50/95 border-emerald-200 text-emerald-800"
        }`}
    >
      <div
        className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center
          ${
            isError
              ? "bg-red-100 text-red-600"
              : "bg-emerald-100 text-emerald-600"
          }`}
      >
        {isError ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="w-5 h-5"
          >
            <circle cx="12" cy="12" r="9" />
            <path
              strokeLinecap="round"
              d="M12 8v4m0 4h.01"
            />
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="w-5 h-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m5 12 4 4L19 6"
            />
          </svg>
        )}
      </div>

      <p className="text-sm sm:text-[15px] font-semibold leading-relaxed break-words">
        {text}
      </p>
    </div>
  );
}

export default Message;
