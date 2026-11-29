# Dashboards from the exporters' projects

`postgres.json`, `valkey.json` and `nats.json` are the dashboards their exporters publish. They are copied
unchanged except that the data source is the provisioned Prometheus, and each has a fixed uid, a title and
the `infrastructure` tag.

| File | Source | Licence |
|---|---|---|
| `postgres.json` | [prometheus-community/postgres_exporter](https://github.com/prometheus-community/postgres_exporter) `postgres_mixin/dashboards/postgres-overview.json` @ `90a293ce` | Apache-2.0 (Copyright 2018 William Rouesnel, Copyright 2021 The Prometheus Authors) |
| `valkey.json` | [oliver006/redis_exporter](https://github.com/oliver006/redis_exporter) `contrib/grafana_prometheus_redis_dashboard.json` @ `7d4e6feb` | MIT, below |
| `nats.json` | [nats-io/prometheus-nats-exporter](https://github.com/nats-io/prometheus-nats-exporter) `walkthrough/grafana-nats-dash.json` @ `1194cbe5` | Apache-2.0 |

The Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0

`valkey.json`:

```
MIT License

Copyright (c) 2016 Oliver

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
