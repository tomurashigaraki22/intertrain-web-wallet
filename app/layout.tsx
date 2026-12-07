import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/layout/providers";
import { Splash } from "@/components/layout/splash";
import { ThemeProvider } from "@/components/layout/theme-provider";

export const metadata: Metadata = {
  title: "Kash Wallet",
  description:
    "Kash, the currency of the new economy. Top up with naira or Espees, pay bills, send money at home or abroad, and spend anywhere with the Kash Card.",
  applicationName: "Kash Wallet",
  // opened from the home screen it runs full screen; the layout already pads for the notch
  appleWebApp: { capable: true, title: "Kash", statusBarStyle: "black-translucent" },
  // account and phone numbers stay plain text, not tap-to-call links
  formatDetection: { telephone: false, email: false, address: false },
};

// the browser bar matches the canvas; theme tokens cannot reach metadata.
// resizes-content: Android shrinks the page for the keyboard, so pinned buttons stay above it
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0c0f" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <Providers>
            {children}
            <Splash />
          </Providers>
        </ThemeProvider>
      </body>
    </html>
  );
}
