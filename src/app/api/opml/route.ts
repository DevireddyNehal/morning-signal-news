import { NextResponse } from "next/server";
import { generateOpml } from "@/lib/export";

export const dynamic = "force-dynamic";

export async function GET() {
  const opml = generateOpml();
  return new NextResponse(opml, {
    status: 200,
    headers: {
      "Content-Type": "text/x-opml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="morning-signal-feeds.opml"',
    },
  });
}
