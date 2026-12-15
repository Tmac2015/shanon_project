import dns from "node:dns";
import mysql, { type Pool, type RowDataPacket } from "mysql2/promise";
import { isAllowedTable, qualifyTable, type AllowedTable } from "./tables";
import { queryMock, type Row } from "./mock-data";

export type DataSource = "mysql" | "mock";

export type QueryResult = {
  rows: Row[];
  total: number;
  columns: string[];
  source: DataSource;
  message?: string;
};

let pool: Pool | null = null;
let lastConnectError: string | null = null;

function envConfig() {
  return {
    host: process.env.MYSQL_HOST || "10.108.110.165",
    port: Number(process.env.MYSQL_PORT || "30903"),
    database: process.env.MYSQL_DATABASE || "ecovacs_agent",
    user: process.env.MYSQL_USER || "shannonreader",
    password: process.env.MYSQL_PASSWORD || "",
  };
}

/**
 * MySQL uses raw TCP. HTTP/SOCKS proxies must never wrap this traffic.
 * Clear proxy env for the process before opening sockets, and pin IPv4.
 */
function bypassProxiesForMysql() {
  const keys = [
    "HTTP_PROXY",
    "HTTPS_PROXY",
    "ALL_PROXY",
    "http_proxy",
    "https_proxy",
    "all_proxy",
    "FTP_PROXY",
    "ftp_proxy",
  ];
  for (const key of keys) {
    if (key in process.env) delete process.env[key];
  }
  const host = envConfig().host;
  const extras = [host, "10.0.0.0/8", "localhost", "127.0.0.1"];
  const existing = (process.env.NO_PROXY || process.env.no_proxy || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const merged = Array.from(new Set([...existing, ...extras])).join(",");
  process.env.NO_PROXY = merged;
  process.env.no_proxy = merged;
}

function getPool(): Pool | null {
  const { password, ...rest } = envConfig();
  if (!password) {
    lastConnectError = "MYSQL_PASSWORD is unset";
    return null;
  }
  if (!pool) {
    bypassProxiesForMysql();
    // Prefer IPv4 for the intranet host (no proxy/tunnel path).
    dns.setDefaultResultOrder("ipv4first");
    pool = mysql.createPool({
      ...rest,
      password,
      connectionLimit: 4,
      connectTimeout: 5000,
      enableKeepAlive: true,
    });
  }
  return pool;
}

function escapeIdent(name: string): string {
  return `\`${name.replace(/`/g, "``")}\``;
}

export async function probeMysql(): Promise<{
  ok: boolean;
  source: DataSource;
  message: string;
}> {
  const p = getPool();
  if (!p) {
    return {
      ok: false,
      source: "mock",
      message: lastConnectError || "MySQL not configured",
    };
  }
  try {
    const conn = await p.getConnection();
    await conn.ping();
    conn.release();
    lastConnectError = null;
    return { ok: true, source: "mysql", message: "Connected to MySQL" };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    lastConnectError = message;
    return {
      ok: false,
      source: "mock",
      message: `MySQL unreachable (${message}); using sample data`,
    };
  }
}

function serializeRows(rows: RowDataPacket[]): Row[] {
  return rows.map((row) => {
    const out: Row = {};
    for (const [key, value] of Object.entries(row)) {
      if (value instanceof Date) {
        out[key] = value.toISOString();
      } else if (typeof value === "bigint") {
        out[key] = Number(value);
      } else if (Buffer.isBuffer(value)) {
        out[key] = value.toString("utf8");
      } else if (
        value === null ||
        typeof value === "string" ||
        typeof value === "number"
      ) {
        out[key] = value;
      } else {
        out[key] = JSON.stringify(value);
      }
    }
    return out;
  });
}

export async function queryTable(
  tableName: string,
  opts: { limit: number; offset: number; q?: string },
): Promise<QueryResult> {
  if (!isAllowedTable(tableName)) {
    throw new Error("Table not allowed");
  }
  const table: AllowedTable = tableName;
  const limit = Math.min(Math.max(opts.limit, 1), 100);
  const offset = Math.max(opts.offset, 0);
  const q = opts.q?.trim() || "";

  const p = getPool();
  if (!p) {
    const mock = queryMock(table, { limit, offset, q: q || undefined });
    return {
      ...mock,
      source: "mock",
      message: "MYSQL_PASSWORD unset — showing sample data",
    };
  }

  try {
    const qualified = qualifyTable(table);
    const [colRows] = await p.query<RowDataPacket[]>(
      `SELECT COLUMN_NAME AS name
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
       ORDER BY ORDINAL_POSITION`,
      [envConfig().database, table],
    );
    const columns = colRows.map((c) => String(c.name));
    if (columns.length === 0) {
      throw new Error(`No columns found for ${table}`);
    }

    const params: Array<string | number> = [];
    let where = "";
    if (q) {
      const likeClauses = columns.map((col) => {
        params.push(`%${q}%`);
        return `CAST(${escapeIdent(col)} AS CHAR) LIKE ?`;
      });
      where = ` WHERE (${likeClauses.join(" OR ")})`;
    }

    const [countResult] = await p.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM ${qualified}${where}`,
      params,
    );
    const total = Number(countResult[0]?.cnt ?? 0);

    const [dataRows] = await p.query<RowDataPacket[]>(
      `SELECT * FROM ${qualified}${where} LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    return {
      rows: serializeRows(dataRows),
      total,
      columns,
      source: "mysql",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    lastConnectError = message;
    const mock = queryMock(table, { limit, offset, q: q || undefined });
    return {
      ...mock,
      source: "mock",
      message: `MySQL at ${envConfig().host}:${envConfig().port} unreachable from this host (${message}). Sample data shown. Direct no-proxy TCP is used; if your PC reaches this intranet IP but cloud does not, fill MYSQL_PASSWORD for when the published host is on that network.`,
    };
  }
}

export { isAllowedTable, ALLOWED_TABLES, TABLE_META } from "./tables";
