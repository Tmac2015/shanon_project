"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import styles from "./TableBrowser.module.css";

type TableInfo = {
  name: string;
  label: string;
  description: string;
  schema: string;
};

type QueryPayload = {
  table: string;
  rows: Record<string, string | number | null>[];
  total: number;
  columns: string[];
  source: "mysql" | "mock";
  message?: string;
  limit: number;
  offset: number;
  q: string | null;
};

const PAGE_SIZE = 25;

export default function TableBrowser() {
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [data, setData] = useState<QueryPayload | null>(null);
  const [q, setQ] = useState("");
  const [draftQ, setDraftQ] = useState("");
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/tables");
        if (!res.ok) throw new Error(`Failed to list tables (${res.status})`);
        const json = await res.json();
        if (cancelled) return;
        setTables(json.tables || []);
        setBanner(json.message || null);
        if (json.tables?.[0]?.name) {
          setSelected(json.tables[0].name);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadRows = useCallback(
    async (table: string, nextOffset: number, nextQ: string) => {
      setError(null);
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(nextOffset),
      });
      if (nextQ.trim()) params.set("q", nextQ.trim());
      const res = await fetch(`/api/tables/${encodeURIComponent(table)}?${params}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Query failed (${res.status})`);
      }
      const json: QueryPayload = await res.json();
      setData(json);
      if (json.message) setBanner(json.message);
    },
    [],
  );

  useEffect(() => {
    if (!selected) return;
    startTransition(() => {
      void loadRows(selected, offset, q).catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
        setData(null);
      });
    });
  }, [selected, offset, q, loadRows]);

  const page = Math.floor(offset / PAGE_SIZE) + 1;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const source = data?.source ?? "mock";

  return (
    <div className={styles.shell}>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>Ecovacs · Shannon</p>
        <h1 className={styles.title}>Shannon DB Viewer</h1>
        <p className={styles.lede}>
          Browse the two allowlisted MySQL tables with paginated JSON-backed
          queries. Sample data appears when the database is unreachable.
        </p>
      </header>

      {(banner || source === "mock") && (
        <div className={styles.banner} role="status">
          <strong>{source === "mock" ? "Sample data" : "Live MySQL"}</strong>
          <span>{banner || "Showing sample rows while MySQL is unavailable."}</span>
        </div>
      )}

      <section className={styles.panel} aria-label="Table browser">
        <div className={styles.controls}>
          <label className={styles.field}>
            <span>Table</span>
            <select
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value);
                setOffset(0);
                setQ("");
                setDraftQ("");
              }}
              disabled={loading || tables.length === 0}
            >
              {tables.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <form
            className={styles.search}
            onSubmit={(e) => {
              e.preventDefault();
              setOffset(0);
              setQ(draftQ);
            }}
          >
            <label className={styles.field}>
              <span>Search</span>
              <input
                value={draftQ}
                onChange={(e) => setDraftQ(e.target.value)}
                placeholder="Filter any column…"
                autoComplete="off"
              />
            </label>
            <button type="submit" className={styles.primary}>
              Apply
            </button>
          </form>
        </div>

        {selected && (
          <p className={styles.meta}>
            <code>{selected}</code>
            {data ? (
              <>
                {" "}
                · {data.total} row{data.total === 1 ? "" : "s"}
                {pending ? " · updating…" : ""}
              </>
            ) : null}
          </p>
        )}

        {error && (
          <div className={styles.error} role="alert">
            {error}
          </div>
        )}

        {!error && !data && loading && (
          <div className={styles.empty}>Loading tables…</div>
        )}

        {data && data.rows.length === 0 && (
          <div className={styles.empty}>No rows match this query.</div>
        )}

        {data && data.rows.length > 0 && (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {data.columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row, idx) => (
                  <tr key={idx}>
                    {data.columns.map((col) => (
                      <td key={col}>
                        <span className={styles.cell}>
                          {row[col] === null || row[col] === undefined
                            ? "—"
                            : String(row[col])}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {data && data.total > 0 && (
          <div className={styles.pager}>
            <button
              type="button"
              disabled={offset <= 0 || pending}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={offset + PAGE_SIZE >= data.total || pending}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
