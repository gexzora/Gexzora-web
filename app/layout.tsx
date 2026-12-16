import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import GexzyWidget from "@/components/GexzyWidget";
import PlatformTabBar from "@/components/PlatformTabBar";
import FirstVisitTour from "@/components/FirstVisitTour";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jbmono",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3050"),
  openGraph: {
    siteName: "GEXZORA",
    type: "website",
    images: ["/gexzora-logo.jpg"],
  },
  title: "GEXZORA | Institutional Gamma Exposure & Options Terminal",
  description:
    "Real-time Gamma Exposure (GEX), Dealer Walls, Zero Gamma Flip, Intraday Hedging Flow, and Options Greeks Terminal.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`dark ${inter.variable} ${jetbrainsMono.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen bg-[#040508] font-sans text-[#dce3ee] antialiased selection:bg-[#1d9bf0]/30 selection:text-sky-100">
        <ThemeProvider>
          {children}
          <GexzyWidget />
          <PlatformTabBar />
          <FirstVisitTour />
        </ThemeProvider>
      </body>
    </html>
  );
}
