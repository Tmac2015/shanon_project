import { NextResponse } from "next/server";
import { isAllowedTable, queryTable } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ name: string }> };

export async function GET(request: Request, { params }: Params) {
  const { name } = await params;
  if (!isAllowedTable(name)) {
    return NextResponse.json(
      { error: "Table not allowlisted", name },
      { status: 404 },
    );
  }

  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") || "25");
  const offset = Number(url.searchParams.get("offset") || "0");
  const q = url.searchParams.get("q") || undefined;

  if (!Number.isFinite(limit) || !Number.isFinite(offset) || limit < 1 || offset < 0) {
    return NextResponse.json(
      { error: "Invalid limit or offset" },
      { status: 400 },
    );
  }

  try {
    const result = await queryTable(name, {
      limit: Math.min(limit, 100),
      offset,
      q,
    });
    return NextResponse.json({
      table: name,
      ...result,
      limit: Math.min(limit, 100),
      offset,
      q: q || null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
