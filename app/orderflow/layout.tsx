import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Flow Speed (Velocity-X) | GEXZORA",
  description: "Intraday option hedging flow.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
