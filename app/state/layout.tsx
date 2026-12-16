import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Strike Detail (D-Pulse) | GEXZORA",
  description: "Dealer positioning strike by strike.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
