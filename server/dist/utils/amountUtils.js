"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseRupeesToPaise = void 0;
const parseRupeesToPaise = (value, allowZero = false) => {
    if (typeof value !== "string" && typeof value !== "number") {
        return null;
    }
    const amountString = String(value).trim();
    // Allow non-negative amounts with up to 2 decimal places.
    if (!/^\d+(\.\d{1,2})?$/.test(amountString)) {
        return null;
    }
    const amount = Number(amountString);
    if (!Number.isFinite(amount)) {
        return null;
    }
    if (allowZero ? amount < 0 : amount <= 0) {
        return null;
    }
    const amountInPaise = Math.round(amount * 100);
    if (!Number.isSafeInteger(amountInPaise)) {
        return null;
    }
    return amountInPaise;
};
exports.parseRupeesToPaise = parseRupeesToPaise;
