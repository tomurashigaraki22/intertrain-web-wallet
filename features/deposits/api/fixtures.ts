import type { DepositAccount } from "./schema";

export const account: Omit<DepositAccount, "accountName"> = {
  accountNumber: "9024417735",
  bankName: "Wema Bank",
};

// kobo per 1 Kash: the market rate, and the buy rate with the ₦100 markup that is shown as the fee
export const MARKET_RATE = 145_300n;
export const BUY_RATE = 155_300n;

// 1.5% on top of the amount, paid by the person (owner decision, 2026-12-06)
export const CARD_FEE_BPS = 150n;

// Flutterwave's test OTP; in the mock a Visa goes to 3D Secure and CVV 000 is declined
export const MOCK_CARD_OTP = "12345";
