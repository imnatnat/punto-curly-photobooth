import { NextResponse } from "next/server";
import { cleanupExpired } from "@/features/storage/cleanup";

export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (
    !process.env.CRON_SECRET ||
    auth !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const deleted = await cleanupExpired();
  return NextResponse.json({ deleted });
}
