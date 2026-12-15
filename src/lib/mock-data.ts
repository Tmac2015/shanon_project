import type { AllowedTable } from "./tables";

export type Row = Record<string, string | number | null>;

const shannonRows: Row[] = [
  {
    id: 1001,
    gate_id: "GATE-SH-01",
    body_code: "ECON-BODY-A",
    act_type: "PASS",
    shannon_score: 0.812,
    region: "CN-East",
    updated_at: "2026-03-12T08:14:22Z",
  },
  {
    id: 1002,
    gate_id: "GATE-SH-02",
    body_code: "ECON-BODY-B",
    act_type: "HOLD",
    shannon_score: 0.441,
    region: "CN-South",
    updated_at: "2026-03-12T09:02:11Z",
  },
  {
    id: 1003,
    gate_id: "GATE-SH-03",
    body_code: "ECON-BODY-A",
    act_type: "PASS",
    shannon_score: 0.903,
    region: "CN-East",
    updated_at: "2026-03-13T01:20:44Z",
  },
  {
    id: 1004,
    gate_id: "GATE-SH-04",
    body_code: "ECON-BODY-C",
    act_type: "REJECT",
    shannon_score: 0.217,
    region: "CN-North",
    updated_at: "2026-03-13T03:55:09Z",
  },
  {
    id: 1005,
    gate_id: "GATE-SH-05",
    body_code: "ECON-BODY-B",
    act_type: "PASS",
    shannon_score: 0.674,
    region: "CN-South",
    updated_at: "2026-03-14T11:08:33Z",
  },
  {
    id: 1006,
    gate_id: "GATE-SH-06",
    body_code: "ECON-BODY-D",
    act_type: "HOLD",
    shannon_score: 0.508,
    region: "CN-West",
    updated_at: "2026-03-14T14:41:18Z",
  },
  {
    id: 1007,
    gate_id: "GATE-SH-07",
    body_code: "ECON-BODY-A",
    act_type: "PASS",
    shannon_score: 0.761,
    region: "CN-East",
    updated_at: "2026-03-15T06:12:57Z",
  },
  {
    id: 1008,
    gate_id: "GATE-SH-08",
    body_code: "ECON-BODY-C",
    act_type: "PASS",
    shannon_score: 0.889,
    region: "CN-North",
    updated_at: "2026-03-15T07:33:02Z",
  },
];

const workflowRows: Row[] = [
  {
    inst_id: "WF-90021",
    workflow_code: "OP-CLEAN-ROUTE",
    status: "RUNNING",
    owner: "ops-bot",
    started_at: "2026-03-14T02:10:00Z",
    ended_at: null,
    site: "Suzhou-01",
  },
  {
    inst_id: "WF-90022",
    workflow_code: "OP-GATE-SYNC",
    status: "SUCCEEDED",
    owner: "shannon-svc",
    started_at: "2026-03-14T03:01:12Z",
    ended_at: "2026-03-14T03:08:44Z",
    site: "Shanghai-02",
  },
  {
    inst_id: "WF-90023",
    workflow_code: "OP-CLEAN-ROUTE",
    status: "FAILED",
    owner: "ops-bot",
    started_at: "2026-03-14T05:22:40Z",
    ended_at: "2026-03-14T05:24:01Z",
    site: "Suzhou-01",
  },
  {
    inst_id: "WF-90024",
    workflow_code: "OP-REPORT-DAILY",
    status: "SUCCEEDED",
    owner: "report-job",
    started_at: "2026-03-15T00:00:05Z",
    ended_at: "2026-03-15T00:04:19Z",
    site: "HQ",
  },
  {
    inst_id: "WF-90025",
    workflow_code: "OP-GATE-SYNC",
    status: "RUNNING",
    owner: "shannon-svc",
    started_at: "2026-03-15T08:15:33Z",
    ended_at: null,
    site: "Shanghai-02",
  },
  {
    inst_id: "WF-90026",
    workflow_code: "OP-CLEAN-ROUTE",
    status: "PENDING",
    owner: "ops-bot",
    started_at: null,
    ended_at: null,
    site: "Nanjing-03",
  },
];

export const MOCK_TABLES: Record<AllowedTable, Row[]> = {
  ecovacs_agent_pub_econ_body_gate_act_shannon_df: shannonRows,
  ecovacs_agent_pub_op_workflow_inst_df: workflowRows,
};

export function queryMock(
  table: AllowedTable,
  opts: { limit: number; offset: number; q?: string },
): { rows: Row[]; total: number; columns: string[] } {
  const all = MOCK_TABLES[table];
  const columns = all.length > 0 ? Object.keys(all[0]) : [];
  const needle = opts.q?.trim().toLowerCase();
  const filtered = needle
    ? all.filter((row) =>
        Object.values(row).some((v) =>
          String(v ?? "")
            .toLowerCase()
            .includes(needle),
        ),
      )
    : all;
  const rows = filtered.slice(opts.offset, opts.offset + opts.limit);
  return { rows, total: filtered.length, columns };
}
