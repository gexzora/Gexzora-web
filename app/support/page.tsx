import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Support | GEXZORA" };

export default function SupportPage() {
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  return (
    <LegalPage
      title="Support"
      draft={false}
      sections={[
        { heading: "Contact us", body: email ? `Email us at ${email}.` : "A support address will be published here before launch." },
        { heading: "Quick help", body: "Press Guide on any platform page for examples, read the Documentation page, or open the Ask Gexzy helper." },
        { heading: "Raise a ticket", body: "Signed-in customers can raise a ticket, get an instant AI suggestion first, and track replies on the tickets page (/support/tickets)." },
        { heading: "When you write", body: "Include the page you were on, the symbol, the time and a screenshot. Never send your password." },
      ]}
    >
      <Link href="/support/tickets" className="mt-8 inline-block rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400">
        Raise or track a ticket
      </Link>
    </LegalPage>
  );
}
