import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Indicators | GEXZORA",
  description: "Indicators for ATAS, NinjaTrader 8 and TradingView.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
