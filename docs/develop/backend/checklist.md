# Backend pull request checklist

Go through this list with your crate open before you open or update a backend pull request. Every reviewer
looks for the same things: fix what you find, add the test that would have caught it, and say in the pull
request which items led to a change.

## Checks

- `buf lint` (repo root) is clean; `cargo build -p tokuly-<domain>` has no warnings;
  `cargo test -p tokuly-<domain>` passes against the dev infrastructure.
- Every crate you touched builds, and so does the crate that implements a proto service you changed.
- Every RPC is tested: the happy path, authorization (someone else's data, no account) and the validation
  errors with their reasons ([testing](../testing.md#backend)).
- Every new RPC has its line in `api_access.rs`; every new setting follows [settings](settings.md).
- The domain's `docs/domains/<domain>.md` lists the events, pushes and notification kinds it adds.

## What reviewers find

1. **A database connection held while asking for another.** A handler that opens a transaction or takes an
   advisory lock and then queries through the pool (`&core.db`, or another domain's helper that uses it)
   needs two connections at once. A few concurrent requests from one account then starve the pool for
   every user. Read on the transaction, or read before taking the lock. Check every `begin()` and
   `pg_advisory` and what runs before the commit, including inside the functions you call; prove it with a
   test that fires as many concurrent calls as the test pool has connections, from one account.
2. **No rate limit on something one account can repeat to hurt others or the server**: anything that
   notifies someone, sends a push, writes a row per call, fans out, or is expensive to compute.
3. **What someone sees changes with another account's state, and that tells them something.** When an
   account is suspended, deleted, blocked or changes a setting, what moves in other people's lists, counts,
   rankings, search results and exports? If a feature hides who did something (anonymous authors, secret
   voters, hidden members, ghost mode), nothing visible to the other side may move with that account's
   state. The same for errors: two different errors, or one before and another after a charge, answer a
   yes/no question about someone for free.
4. **An action that removes the handle the victim needs.** If the sender can withdraw, delete, edit or leave
   and the recipient then cannot block, mute or report what they received, harassment is free. Blocking and
   reporting work on anything that was delivered.
5. **Money and rewards settle exactly once and are not lost.** A grant or charge that failed after the state
   change is retried from every later entry point, not only within a time window. Decide what a paid-for
   thing contains at payment and store it instead of recomputing it from live state.
6. **Two requests at once.** For every "check, then write": what happens when two requests pass the check
   together? The database enforces it (unique index, `FOR UPDATE`, a conditional `UPDATE … WHERE` whose row
   count you check). Test each place that depends on a lock, uniqueness or ordering with requests that
   really run concurrently (`tokio::join!`, `futures::future::join_all`).
7. **Staff powers used on oneself.** A moderator or admin RPC that reveals hidden information refuses when
   the staff member is a party to the item.
8. **Small groups defeat anonymity.** "Anonymous among friends" with one friend is not anonymous; an
   aggregate over one person is that person's value. Such features have a minimum group size.
9. **Retention and purge clocks.** A purge that counts from creation instead of removal deletes evidence the
   moment the owner removes something old, and a report filed just before cannot be acted on.
10. **Events arrive at least once and out of order.** Every consumer gives the same result when an event
    arrives twice, late, or after its row is gone ([events](cross-domain.md#events)).
