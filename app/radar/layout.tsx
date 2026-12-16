import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Market Radar | GEXZORA",
  description: "Gamma picture across symbols at a glance.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
