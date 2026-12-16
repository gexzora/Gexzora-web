import React from "react";

export default function DemoDataNotice({ source }: { source?: string }) {
  if (!source || source === "LIVE_GEXBOT") return null;
  return (
    <div
      role="status"
      className="border-b border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-center text-[11px] font-semibold text-amber-300"
    >
      Sample data — these are not live market prices. Please do not trade from them.
    </div>
  );
}
