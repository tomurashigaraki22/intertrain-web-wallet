import { notConnected } from "@/api/not-connected";
import type { Approval } from "@/hooks/use-approve";
import type { BankDetails, Offer, Order, OrderInput, Rating, Side } from "./schema";

export const getOffers = (_side: Side): Promise<Offer[]> => notConnected("The P2P market");
export const getOrders = (): Promise<Order[]> => notConnected("Your P2P orders");
export const getOrder = (_id: string): Promise<Order> => notConnected("This order");
export const createOrder = (_input: OrderInput, _approval: Approval | null): Promise<Order> =>
  notConnected("Opening an order");
export const markPaid = (_id: string): Promise<Order> => notConnected("Updating the order");
export const release = (_id: string, _approval: Approval | null): Promise<Order> =>
  notConnected("Releasing Kash");
export const cancelOrder = (_id: string, _reason: string): Promise<Order> =>
  notConnected("Canceling the order");
export const openDispute = (_id: string, _reason: string): Promise<Order> =>
  notConnected("Opening a dispute");
export const getPayoutAccount = (): Promise<BankDetails> => notConnected("Your payout account");
export const sendMessage = (_id: string, _text: string): Promise<Order> =>
  notConnected("Messaging the merchant");
export const rateOrder = (_id: string, _rating: Rating): Promise<Order> =>
  notConnected("Rating the trade");
