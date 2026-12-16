import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Documentation | GEXZORA",
  description: "How to use GEXZORA and install the indicators.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
