import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// A single, familiar sans for the whole app — no display face, no serif,
// no mono. Contemporary and legible, the way a daily-use app should read.
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "THERE",
    template: "%s · THERE",
  },
  description:
    "Remember every night you were THERE. Discover live comedy, music and theatre, log the shows you've attended, and build a record of your live-event history.",
};

export const viewport: Viewport = {
  themeColor: "#F5F4F0",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        {children}
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
