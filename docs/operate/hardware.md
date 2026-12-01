# Hardware

## Reference server

Tokuly's defaults (encoding quality, ML models, concurrency, storage quotas) target a server like this: 8 cores / 16
threads, 60 GB RAM, an RTX-class NVIDIA GPU, and a large HDD NAS for bulk data (media, recordings, map tiles, backups)
while the local SSD keeps databases and hot data. The GPU is the normal path for ML and encoding, the CPU the fallback.
Smaller servers turn the knobs below down.

## Memory

Every service in [`compose.yaml`](../../compose.yaml) has a memory limit (`mem_limit`); a service over its limit is
killed and restarted alone. When the machine itself runs short, the kernel picks PostgreSQL last (`oom_score_adj`).
The defaults fit **4 GB**. With **8 GB** or more, add to `.env` and run `docker compose up -d`:

```sh
POSTGRES_SHARED_BUFFERS=512MB
POSTGRES_WORK_MEM=8MB
POSTGRES_EFFECTIVE_CACHE_SIZE=3GB
POSTGRES_MEM_LIMIT=1536m
POSTGRES_MEM_RESERVATION=1g
CLICKHOUSE_MEM_LIMIT=1536m
MEILI_MAX_INDEXING_MEMORY=384MiB
MEILI_MAX_INDEXING_THREADS=2
SEARCH_MEM_LIMIT=768m
VALKEY_MAXMEMORY=384mb
VALKEY_MEM_LIMIT=512m
WORKER_MEM_LIMIT=1536m
```

| Service | 4 GB | 8 GB |
|---|---|---|
| postgres | 768 MB | 1.5 GB |
| clickhouse | 768 MB | 1.5 GB |
| search (Meilisearch) | 384 MB | 768 MB |
| valkey | 256 MB | 512 MB |
| worker (FFmpeg transcodes) | 768 MB | 1.5 GB |
| api / realtime | 384 / 256 MB | same |
| the other services | 128–384 MB each | same |

The limits add up to more than the machine's RAM: the services never all peak together. The `monitoring` and `observability` profiles are not in the budget
([`monitoring.md`](monitoring.md)).

- Valkey never evicts (`noeviction`): it also holds revoked sessions, and losing them would let revoked tokens work.
  At `maxmemory` writes are refused and the server logs it.
- PostgreSQL connections are 20 each for api, realtime and worker (`TOKULY_DATABASE_MAX_CONNECTIONS`); the rest is for
  `docker compose run` and backups.
- Find a service that was killed with
  `docker inspect --format '{{.State.OOMKilled}} {{.RestartCount}}' tokuly-<service>-1`; if it repeats, raise its limit
  in `.env` (variable names in `compose.yaml`).

## GPU

The stamp editor's 「背景を消す」 cuts the subject (pet, dish, thing, person) out of a photo with a segmentation
model ([BiRefNet](https://github.com/ZhengPeng7/BiRefNet), run by ONNX Runtime) inside the API container.

1. Install the NVIDIA driver and the [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html) on the host.
2. Add `COMPOSE_FILE=compose.yaml:compose.gpu.yaml` to `.env` and run `docker compose up -d`.

[`compose.gpu.yaml`](../../compose.gpu.yaml) reserves the GPU for the API and raises its memory limit for the model and
CUDA. The `backend` image carries ONNX Runtime and the CUDA libraries; the model weights are downloaded on first use,
checked against a pinned SHA-256 and kept in the `stamp-models` volume.

`TOKULY_STAMP_CUTOUT_DEVICE` is `gpu`, `cpu` or `off`. Without a GPU the editor cuts by colour; `cpu` runs a lighter model
at tens of seconds and several GB of memory per photo, for servers that can spare them.
