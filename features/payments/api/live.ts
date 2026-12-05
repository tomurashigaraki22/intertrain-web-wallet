import { notConnected } from "@/api/not-connected";
import type { Approval } from "@/hooks/use-approve";
import type { PaymentRequest, PaymentResult, Quote } from "./schema";

export const getQuote = (_request: PaymentRequest): Promise<Quote> => notConnected("Payments");
export const pay = (
  _request: PaymentRequest,
  _quote: Quote,
  _approval: Approval | null
): Promise<PaymentResult> => notConnected("Payments");
