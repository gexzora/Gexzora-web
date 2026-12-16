import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Levels (Z-Gamma) | GEXZORA",
  description: "Today's gamma ceiling, floor and flip line on a live chart.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
