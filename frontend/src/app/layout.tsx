import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AppProvider } from "@/lib/store";
import { Header } from "@/components/Header";
import { LiteracyHowToReadProvider } from "@/components/LiteracyHowToReadContext";
import { AppShell } from "@/components/AppShell";
import { PageViewTracker } from "@/components/PageViewTracker";
import { MobileBridge } from "@/components/MobileBridge";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SoulPendingPopup } from "@/components/soul/SoulPendingPopup";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

const inter = Inter({ subsets: ["latin"] });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#121513" },
  ],
};

const previewBase =
  process.env.VERCEL_ENV &&
  process.env.VERCEL_ENV !== "production" &&
  process.env.VERCEL_URL
    ? new URL(`https://${process.env.VERCEL_URL}`)
    : new URL("https://hdbaseline.com");

export const metadata: Metadata = {
  metadataBase: previewBase,
  title: "Baseline: chart, today’s sky, grounded protocols",
  description:
    "Your natal chart, today’s sky, Protocols that use what you already own, and Soul: informational, not medical advice.",
  openGraph: {
    title: "Baseline: chart, today’s sky, grounded protocols",
    description:
      "Your natal chart, today’s sky, Protocols that use what you already own, and Soul: informational, not medical advice.",
    url: "https://hdbaseline.com",
    siteName: "HD Baseline",
    type: "website",
    images: [
      {
        url: "/og/share-1200x630.png",
        width: 1200,
        height: 630,
        alt: "HD Baseline: Baseline. Chart · Today · Protocols · Soul.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Baseline: chart, today’s sky, grounded protocols",
    description:
      "Your natal chart, today’s sky, Protocols that use what you already own, and Soul: informational, not medical advice.",
    images: ["/og/share-1200x630.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-canvas text-fg antialiased`}>
        <Script id="baseline-theme-boot" strategy="beforeInteractive">
          {THEME_BOOT_SCRIPT}
        </Script>
        <Script id="baseline-session-presence-boot" strategy="beforeInteractive">
          {`try{var p=window.location.pathname;if((p==="/login"||p==="/login/")&&localStorage.getItem("hd-biohack:session-token")){document.documentElement.setAttribute("data-baseline-session-pending","1");setTimeout(function(){document.documentElement.removeAttribute("data-baseline-session-pending")},3500)}}catch(e){}`}
        </Script>
        <ThemeProvider>
          <AppProvider>
            <LiteracyHowToReadProvider>
              <MobileBridge />
              <Header />
              <PageViewTracker />
              <AppShell>{children}</AppShell>
              <SoulPendingPopup />
            </LiteracyHowToReadProvider>
          </AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
