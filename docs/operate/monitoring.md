# Monitoring

The `monitoring` Compose profile runs Prometheus and a Grafana with Tokuly's dashboards.

```sh
# .env (comma-separate other profiles)
COMPOSE_PROFILES=monitoring
TOKULY_OTLP_METRICS_ENDPOINT=http://prometheus:9090/api/v1/otlp/v1/metrics
TOKULY_STORAGE_METRICS_ENDPOINT=http://prometheus:9090/api/v1/otlp/v1/metrics
```

After `docker compose up -d`, open http://localhost:3002: the dashboards are there without a login.

| Dashboard | Shows |
|---|---|
| Tokuly | requests, errors and latency per RPC, realtime connections, event lag and dead letters, jobs, federation delivery |
| Infrastructure | the essentials of PostgreSQL, Valkey, NATS, ClickHouse, storage and LiveKit |
| Postgres / Valkey / NATS | the exporter projects' own dashboards ([sources and licences](../../infra/grafana/dashboards/Infrastructure/NOTICE.md)) |

- **Collection.** PostgreSQL, Valkey and NATS have exporters beside them; Prometheus scrapes ClickHouse and LiveKit
  directly. The backend and the storage service push OTLP to Prometheus (its OTLP receiver; no collector in between).
- **Exposure.** Grafana listens on `127.0.0.1` only and is read-only: dashboards come from the files in
  [`infra/grafana`](../../infra/grafana), edits in the UI are not kept. Prometheus and the exporters publish no ports.
- **Elsewhere.** To send metrics to another backend (Grafana Cloud, Datadog, an OTel Collector), change the OTLP
  endpoints.
- **Memory.** The profile adds about 1.1 GB of limits outside the budget in [`hardware.md`](hardware.md#memory).

The `observability` profile is a different thing: a Grafana with traces, logs and metrics (Loki, Tempo, Prometheus) at
http://localhost:3001. It needs `TOKULY_OTLP_ENDPOINT=http://observability:4317`.

| Variable (`.env`) | Default | Meaning |
|---|---|---|
| `TOKULY_MONITORING_PORT` | `3002` | Grafana's port, bound to `127.0.0.1` |
| `TOKULY_METRICS_RETENTION` | `15d` | how long Prometheus keeps metrics |
| `TOKULY_OTLP_METRICS_ENDPOINT` | none | where the backend sends metrics (OTLP/HTTP, full URL); unset, they go with the traces to `TOKULY_OTLP_ENDPOINT` |
| `TOKULY_STORAGE_METRICS_ENDPOINT` | none | where the storage service sends metrics (OTLP/HTTP) |
