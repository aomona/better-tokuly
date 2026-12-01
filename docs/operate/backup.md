# Backup, restore and update

For a single-host Docker Compose stack. Back up before every update.

```sh
tools/backup.sh                         # to backups/<timestamp>/; the stack pauses for about a minute
tools/restore.sh backups/<timestamp>    # on a new machine: restore into a stack without data and start it
```

| What | How | If lost |
|---|---|---|
| PostgreSQL | `pg_dump --format=custom` (`postgres.dump`) | unrecoverable |
| Files (`storage-data`) | the volume as is (`storage-data.tar`) | unrecoverable |
| `.env`, `config/` | copied | unrecoverable; sealed data needs the same `TOKULY_SECRET` |
| NATS (`nats-data`) | volume | queued events and jobs, and undeliverable messages |
| Valkey (`valkey-data`) | volume | rate limits and the list of revoked sessions |
| ClickHouse (`clickhouse-data`) | volume; `--no-analytics` skips it | analytics start empty |
| Caddy (`edge-data`) | volume | HTTPS certificates are issued again |
| Meilisearch | not backed up | rebuilt from the database after a restore |

Map tiles and assets download again at start, and live recordings (`recordings`) hold only work in progress.

- The backend and everything it writes to stop during the copy so all parts agree; what ran before is started again at
  the end, also when the backup fails. The database is dumped before the files, so a file never lacks its row.
- `images.txt` records the images that wrote the backup. Restore with the same `TOKULY_VERSION`; a newer one catches up
  through `tokuly migrate` at start.
- A database that has had a migration applied cannot go back to an older image (the old `tokuly migrate` refuses
  migrations it does not know). Roll back by restoring the backup taken before the update.
- **A backup holds every secret.** Its directory is readable by its owner only. Encrypt it (`age`, `gpg`) before it
  leaves the machine; the scripts send it nowhere.

## Update

The compose file and the images must be the same version.

```sh
tools/backup.sh
git pull                 # compose file and scripts (use the release kit's compose.yaml for a release)
tools/init-env.sh        # adds secrets the new version needs; changes nothing else
docker compose pull      # new images
docker compose up -d     # swap them; tokuly migrate runs first
```

- `docker compose up -d` alone keeps the images you have; `pull` is what updates them.
- On a release, take `compose.yaml` from that release's kit and set `TOKULY_VERSION` in `.env`.
- When building from the checkout, use `docker compose up -d --build` instead of `pull`.

## Restore

`tools/restore.sh <dir>` restores `.env` and `config/`, writes the volumes back, loads the database and starts the
stack. Search is rebuilt by the worker after start, so results are incomplete for a while.

It stops when the stack already has data, or when `.env` or `config/` differ from the backup's. `--replace` discards
the current data and keeps the old files as `.env.before-restore` and `config.before-restore/`.

## Schedule

Nightly at 04:00, keeping the newest 7:

```cron
0 4 * * * cd /srv/tokuly && tools/backup.sh --keep 7 >>/var/log/tokuly-backup.log 2>&1
```

`--dir /mnt/backup` puts the backups on another disk. The Stack workflow proves the round trip on every run
(`tools/ci/backup-roundtrip.sh`: create data, back up, delete, restore, check).
