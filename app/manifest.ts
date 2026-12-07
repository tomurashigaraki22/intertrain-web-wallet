import type { MetadataRoute } from "next";

// a static export writes this once as /manifest.webmanifest
export const dynamic = "force-static";

// colours match the dark icon tile, so the launch screen and the icon read as one
const INK = "#0c0c0f";

const shortcut = (name: string, url: string, description: string) => ({
  name,
  short_name: name,
  description,
  url,
  icons: [{ src: "/icons/icon-96.png", sizes: "96x96", type: "image/png" }],
});

const screenshot = (name: string, label: string) => ({
  src: `/screenshots/${name}.jpg`,
  sizes: "780x1688",
  type: "image/jpeg",
  form_factor: "narrow" as const,
  label,
});

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kash Wallet",
    short_name: "Kash",
    description:
      "Kash, the currency of the new economy. Top up with naira or Espees, pay bills, send money at home or abroad, and spend anywhere with the Kash Card.",
    lang: "en-NG",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: INK,
    theme_color: INK,
    categories: ["finance", "business", "utilities"],
    prefer_related_applications: false,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      shortcut("Send", "/send/", "Send Kash to a @username"),
      shortcut("Pay bills", "/pay/", "Airtime, data, electricity and TV"),
      shortcut("Add money", "/add-money/", "Top up your Kash"),
      shortcut("Activity", "/activity/", "Your payments and receipts"),
    ],
    screenshots: [
      screenshot("home", "Your Kash and Spend balances"),
      screenshot("pay", "Pay bills from your Spend balance"),
      screenshot("activity", "Every payment, with receipts"),
    ],
  };
}
