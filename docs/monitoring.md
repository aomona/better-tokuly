# メトリクスとダッシュボード（Prometheus と Grafana）

`monitoring` プロファイルで、Prometheus と、Tokuly 用のダッシュボード入りの Grafana が動きます。

```sh
# .env（ほかのプロファイルとはカンマ区切り）
COMPOSE_PROFILES=monitoring
TOKULY_OTLP_METRICS_ENDPOINT=http://prometheus:9090/api/v1/otlp/v1/metrics
TOKULY_STORAGE_METRICS_ENDPOINT=http://prometheus:9090/api/v1/otlp/v1/metrics
```

`docker compose up -d` のあと http://localhost:3002 を開くと、ログインなしで「Tokuly」ダッシュボードが出ます。

| ダッシュボード | 中身 |
|---|---|
| Tokuly | RPC ごとのリクエスト数・エラー・p50/p95/p99、リアルタイム接続数、イベントの遅れと届かなかったイベント、ジョブ、連合の配送 |
| Infrastructure | PostgreSQL・Valkey・NATS・ClickHouse・ストレージ・LiveKit の要点（サービスごとに 1 色） |
| Postgres / Valkey / NATS | 各エクスポーターのプロジェクトが公開しているダッシュボード（[出典とライセンス](../infra/grafana/dashboards/Infrastructure/NOTICE.md)） |

- **集め方**: PostgreSQL・Valkey・NATS は隣のエクスポーター、ClickHouse と LiveKit は組み込みのエンドポイントを
  Prometheus が読みに行きます。バックエンドとストレージ（RustFS）は OTLP で Prometheus に送ります
  （Prometheus 3 の OTLP 受信。間にコレクターはいりません）。
- **見えるところ**: Grafana はこのマシンの `127.0.0.1` だけで待ち受け、閲覧専用です（ダッシュボードは
  `infra/grafana` のファイルから。画面で直しても保存されません）。Prometheus とエクスポーターのポートは
  外に出していません。
- **別の置き場所に送る**（Grafana Cloud、Datadog、OTel Collector など）: OTLP の送り先を変えるだけです。
- **メモリ**: 合わせて上限約 1.1 GB（Prometheus 384 MB、Grafana 512 MB、エクスポーター 64 MB × 3）。4 GB の予算
  （[`memory.md`](memory.md)）には入っていません。

| 変数（`.env`） | 既定 | 中身 |
|---|---|---|
| `TOKULY_MONITORING_PORT` | `3002` | Grafana のポート（`127.0.0.1` のみ） |
| `TOKULY_METRICS_RETENTION` | `15d` | Prometheus がメトリクスを残す期間 |
| `TOKULY_OTLP_METRICS_ENDPOINT` | — | バックエンドのメトリクスの送り先（OTLP/HTTP、URL 全体）。空なら `TOKULY_OTLP_ENDPOINT` にトレースと一緒に送る |
| `TOKULY_STORAGE_METRICS_ENDPOINT` | — | ストレージ（RustFS）のメトリクスの送り先（OTLP/HTTP） |
