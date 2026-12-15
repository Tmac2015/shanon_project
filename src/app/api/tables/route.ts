import { NextResponse } from "next/server";
import { ALLOWED_TABLES, TABLE_META, probeMysql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const probe = await probeMysql();
  return NextResponse.json({
    tables: ALLOWED_TABLES.map((name) => ({
      name,
      ...TABLE_META[name],
    })),
    source: probe.source,
    message: probe.message,
  });
}
