import type { Metadata } from "next";
import { GiveQrScreen } from "@/features/deposits";

export const metadata: Metadata = { title: "Scan to give · Kash" };

export default function GiveQrPage() {
  return <GiveQrScreen />;
}
