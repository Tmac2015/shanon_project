export const ALLOWED_TABLES = [
  "ecovacs_agent_pub_econ_body_gate_act_shannon_df",
  "ecovacs_agent_pub_op_workflow_inst_df",
] as const;

export type AllowedTable = (typeof ALLOWED_TABLES)[number];

export const TABLE_META: Record<
  AllowedTable,
  { label: string; description: string; schema: string }
> = {
  ecovacs_agent_pub_econ_body_gate_act_shannon_df: {
    label: "Shannon gate activity",
    description: "Economic body gate act Shannon dataframe",
    schema: "ecovacs_agent",
  },
  ecovacs_agent_pub_op_workflow_inst_df: {
    label: "Workflow instances",
    description: "Operational workflow instance dataframe",
    schema: "ecovacs_agent",
  },
};

export function isAllowedTable(name: string): name is AllowedTable {
  return (ALLOWED_TABLES as readonly string[]).includes(name);
}

export function qualifyTable(name: AllowedTable): string {
  return `\`${TABLE_META[name].schema}\`.\`${name}\``;
}
