# Ecovacs Shannon Viewer

Browse two allowlisted MySQL tables from the Ecovacs Shannon dataset, with a JSON HTTP API and a paginated web UI.

## Tables (allowlist only)

- `ecovacs_agent.ecovacs_agent_pub_econ_body_gate_act_shannon_df`
- `ecovacs_agent.ecovacs_agent_pub_op_workflow_inst_df`

## API

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/tables` | List allowlisted tables + connection status |
| `GET` | `/api/tables/:name?limit=&offset=&q=` | Paginated rows (parameterized; whitelist only) |
| `GET` | `/api/health` | Health + MySQL probe |

## Configuration

Environment variables:

- `MYSQL_HOST` (default `10.108.110.165`)
- `MYSQL_PORT` (default `30903`)
- `MYSQL_DATABASE` (default `ecovacs_agent`)
- `MYSQL_USER` (default `shannonreader`)
- `MYSQL_PASSWORD` (**required** for live DB; never commit)

When MySQL is unreachable or `MYSQL_PASSWORD` is unset, the API and UI serve labeled sample data.

## Local development

```bash
npm install
npm run dev
```

```bash
npm run build && npm start
```
