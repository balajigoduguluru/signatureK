import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Inter } from "next/font/google";
import ThemeProvider from "@/components/ThemeProvider";
import QueryProvider from "@/components/QueryProvider";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import CommandPalette from "@/components/CommandPalette";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  variable: "--font-bodoni",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0B0B0B",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Signature K | Luxury Album Design & Printing",
  description:
    "Bespoke album layout and printing services for wedding photographers, capturing memories with unparalleled elegance.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Signature K",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`antialiased ${bodoni.variable} ${inter.variable} font-sans`}>
      <body className="min-h-screen flex flex-col font-sans bg-background text-foreground">
        <ThemeProvider>
          <PreferencesProvider>
            <QueryProvider>
              {children}
              <OfflineIndicator />
              <CommandPalette />
            </QueryProvider>
          </PreferencesProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}