import { NextResponse } from "next/server";
import { probeMysql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const probe = await probeMysql();
  return NextResponse.json({
    ok: true,
    db: probe,
  });
}
