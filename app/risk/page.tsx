import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Risk Disclosure | GEXZORA" };

export default function RiskPage() {
  return (
    <LegalPage
      title="Risk Disclosure"
      sections={[
        { heading: "Trading is risky", body: "Options and futures trading can lose money quickly, including more than you put in. Trade only with money you can afford to lose." },
        { heading: "Levels are estimates", body: "Gamma levels, walls and flip lines are calculated from option data. They are not guarantees of where price will go." },
        { heading: "Not advice", body: "Nothing on this site, including the playbook text and the chat helper, is a recommendation to buy or sell." },
        { heading: "Past results", body: "Past behaviour of a level or strategy does not predict future results." },
      ]}
    />
  );
}
