import { notFound } from "next/navigation";
import { SplashLoop } from "./splash-loop";

export default function SplashPreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <SplashLoop />;
}
