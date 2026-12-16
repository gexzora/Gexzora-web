import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms of Use | GEXZORA" };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      sections={[
        { heading: "What GEXZORA is", body: "GEXZORA provides market-structure charts and trading-platform indicators for information and education. It does not place trades and does not give personal investment advice." },
        { heading: "Your account", body: "Keep your sign-in details private. You are responsible for activity on your account." },
        { heading: "Acceptable use", body: "Do not copy, resell or redistribute the data, software or indicators, and do not attempt to disrupt the service or access it by automated scraping." },
        { heading: "Availability", body: "Market data comes from third parties and can be delayed, wrong or unavailable. Features may change while the product is in development." },
        { heading: "Liability", body: "Trading decisions are yours alone. To the extent the law allows, GEXZORA is not responsible for trading losses." },
      ]}
    />
  );
}
