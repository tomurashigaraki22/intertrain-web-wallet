import type { Metadata } from "next";
import { GiveFlow } from "@/features/deposits";

export const metadata: Metadata = { title: "Give an offering · Kash" };

export default function GivePage() {
  return <GiveFlow />;
}
