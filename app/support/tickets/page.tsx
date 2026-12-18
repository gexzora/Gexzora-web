import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import SupportCenter from "@/components/SupportCenter";

export const metadata: Metadata = { title: "Support tickets | GEXZORA" };

export default function TicketsPage() {
  return (
    <LegalPage title="Support tickets" draft={false} sections={[]}>
      <SupportCenter />
    </LegalPage>
  );
}
