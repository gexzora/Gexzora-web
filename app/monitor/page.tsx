import type { Metadata } from "next";
import SessionMonitor from "@/components/SessionMonitor";

export const metadata: Metadata = {
  title: "GEXZORA | Gexzora Glimpz — Regime, Walls & Flow",
};

export default function MonitorPage() {
  return <SessionMonitor />;
}
