import type { Metadata } from "next";
import AdminSupport from "@/components/AdminSupport";

export const metadata: Metadata = { title: "Support inbox | GEXZORA", robots: { index: false } };

export default function AdminSupportPage() {
  return (
    <div className="min-h-screen bg-[#040508]">
      <AdminSupport />
    </div>
  );
}
