import "./globals.css";
import { Wsk, WSK_TEXT } from "@/lib/symbol";

export const metadata = {
  title: "Intertrain Wallet — The wallet for Intertrain",
  description: `Self-custody wallet for Intertrain. Send ${WSK_TEXT}, manage tokens and sign on your own device.`,
  icons: { icon: "/favicon.png" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
