import "./globals.css";
import { WSK_TEXT } from "@/lib/symbol";

export const metadata = {
  title: "Kash Wallet",
  description: `Hold, send and trade ${WSK_TEXT} on Intertrain. A self-custody wallet: your keys never leave your device.`,
  icons: { icon: "/favicon.png", apple: "/kash-icon.png" },
};

export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0c0a09" };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@300;400;500;600&display=swap" rel="stylesheet" />
        {/* Manrope has no naira sign; Noto Sans supplies just that glyph */}
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans:wght@300;400;500&text=%E2%82%A6&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
