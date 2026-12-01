# Demo

A demo simulator makes a fresh server feel lived in: bots walk around the map, chat in groups and post notes, stories
and shorts. It is off by default.

```sh
tools/demo-env.sh        # adds the demo's settings to .env
docker compose up -d     # the demo container creates the bots and starts them
```

Searching for `demo` finds the bots (`@demo_yui` and others). A friend request to one is accepted at once, and the
bots send requests of their own.

`tools/demo-env.sh` (run after `tools/init-env.sh`, safe to repeat) puts `demo` in `COMPOSE_PROFILES` and adds
`TOKULY_DEV_DEMO_OPERATORS` (random addresses of the accounts that own the bots, five bots each) and
`TOKULY_DEV_DEMO_PASSWORD` (random). The server and the simulator both read them: the server gives the demo's rights only
to an account at those addresses that knows the password. The remaining knobs are `TOKULY_DEMO_*` variables
(`tokuly demo --help` lists them with defaults): centre and radius of the area (keep it inside `TOKULY_MAP_REGION_BBOX`),
number of bots, seed, pace, and the episode (what happens; fix it for the same demo every time).

- Bots are ordinary clients of the public API: audiences, blocks and rate limits apply.
- They carry the bot mark and send their position as a simulation, so they never appear in Bump or nearby people.
- They never write to strangers and show no real person or address.
- Only the bots of the designated operator accounts may write (chat, posts); coins are excluded.
- Tokens are reused across starts and recreated only when revoked; the API's backoff is honoured.
- With a routing engine (`[geo] routing_url`) they follow real roads.

To stop, remove `demo` from `COMPOSE_PROFILES` and run `docker compose up -d --remove-orphans`. The bots and their posts
stay; delete them from 「開発者 → ボット」 as the operator account, and remove `TOKULY_DEV_DEMO_OPERATORS` to withdraw
the rights.

Without Docker, run the server with the same variables and the simulator beside it:

```sh
tag=$(openssl rand -hex 6)    # random, so nobody can register these addresses first
export TOKULY_DEV_DEMO_OPERATORS=demo-$tag-1@demo.tokuly.invalid,demo-$tag-2@demo.tokuly.invalid
export TOKULY_DEV_DEMO_PASSWORD=$(openssl rand -hex 24)
(cd backend && cargo run -p tokuly-server -- all)
(cd backend && cargo run -p tokuly-server -- demo)      # in another terminal
```
