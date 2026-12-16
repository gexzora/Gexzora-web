import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy | GEXZORA" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy"
      sections={[
        { heading: "What we store", body: "If you create an account: your name, email address, a protected form of your password and your plan. We also keep price alerts you set up and security logs of sign-ins and account changes." },
        { heading: "Cookies and browser storage", body: "We use cookies to keep you signed in. Display choices such as theme and chart settings are saved in your browser." },
        { heading: "Service providers", body: "Sign-in may be handled by Supabase. Market data is requested from our data provider by our server." },
        { heading: "Your choices", body: "You can ask us to show, correct or delete your account information through the Support page." },
      ]}
    />
  );
}
