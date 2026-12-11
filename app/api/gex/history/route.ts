import { NextRequest, NextResponse } from "next/server";
import { getGexData } from "@/lib/gexbot-client";
import {
  getEodHistory,
  getRecordedDates,
  getRecordedSnapshots,
  getSnapshotsForDate,
} from "@/lib/history-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const ticker = (searchParams.get("ticker") || "SPX").toUpperCase();
    const mode = searchParams.get("mode") === "eod" ? "eod" : "intraday";
    const date = searchParams.get("date");

    // Session replay for one calendar date (recorded ticks) + list of available dates
    if (date !== null || searchParams.get("dates") === "1") {
      const dates = await getRecordedDates(ticker);
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json({ ticker, mode: "dates", dates, records: [] });
      }
      const records = await getSnapshotsForDate(ticker, date);
      return NextResponse.json({
        ticker,
        mode: "date",
        date,
        dates,
        source: "RECORDED_SNAPSHOTS",
        records,
      });
    }

    const current = await getGexData(ticker, "classic", "zero");

    if (mode === "eod") {
      const eod = await getEodHistory(
        ticker,
        current.spot,
        current.majors.zeroGamma,
        current.majors.callWall,
        current.majors.putWall
      );
      return NextResponse.json({
        ticker,
        mode: "eod",
        source: eod.source,
        records: eod.records,
      });
    }

    const recorded = await getRecordedSnapshots(ticker);
    return NextResponse.json({
      ticker,
      mode: "intraday",
      source: current.source,
      records: recorded,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load history" },
      { status: 500 }
    );
  }
}
