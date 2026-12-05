import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { WSK_TEXT } from "@/lib/symbol";

export const metadata = {
  title: "Intertrain Wallet",
  description: `Get and hold ${WSK_TEXT} on Intertrain. A self-custody wallet: your keys never leave your device.`,
  icons: { icon: "/favicon.png" },
};

// the browser bar matches the canvas; theme tokens cannot reach metadata
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
