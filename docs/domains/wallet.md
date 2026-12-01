# wallet — コイン

Crate `tokuly-wallet`, migrations `1400_wallet.sql`,
`1401_wallet_spending_limits.sql`, `1402_wallet_voided_checkouts.sql`, API
`tokuly.wallet.v1` (`WalletService`, `EarningsService`, `WalletAdminService`,
realtime `WalletEvent`). Depends on `identity`.

Virtual currency for gifts and paid stamp packs. No real payment processor is
bundled: purchases go through a pluggable provider interface with a built-in
`development` provider that grants coins.

## Behaviour

- **Double-entry ledger.** Every movement is one row in `wallet_entries` plus
  postings in `wallet_postings` that sum to zero; balances never go negative;
  every movement is idempotent on a caller-supplied key.
- Each user has spendable coins and creator earnings (received gifts, stamp
  sales), kept apart. Earnings can be paid out: a payout request holds the
  coins, staff approve, reject or mark it paid, and a rejection or
  cancellation refunds them.
- Entry kinds: `grant` (purchases, daily bonus, other domains), `spend`,
  `transfer` (coins to earnings, plus the platform fee), `refund`, `payout`,
  `payout_settlement`, `adjustment` (staff) and `closure` (account deletion).
- Also: balance, ledger history, coin packages on sale, purchase through the
  provider flow, the daily login bonus (a streak ladder), the spending limit,
  an earnings summary and payout requests.

### Spending limit

Under 18 (on the day of the charge, `tokuly_identity::age::is_minor`) an
account spends at most a monthly amount in Japan time. Anyone may choose a
lower limit of their own (a minor's cannot clear the ceiling); it stays when
they turn 18, and the lower one is in force. Spending is the price of coin
purchases paid that month or still waiting for payment, plus the `transfer`
entries paid that month and not refunded; one coin counts as ¥1. A purchase
that failed, was cancelled or expired counts until the provider has voided its
checkout, since until then it may still be paid. Grants, spends and
everything received are not spending. `StartPurchase` and every transfer check
the limit under the payer's account row lock; a purchase is checked when it
starts, never when it completes, so money that was taken always becomes coins.

### Account deletion

Bookkeeping stays, unlinked; personal data goes, in one transaction: open
payout requests are cancelled and their held coins forfeited; the user is
removed from every ledger entry (counterparts keep their side of a transfer,
without a name; where the user was the hidden party the transfer cannot
be refunded); purchases, payouts and adjustments lose their user, payout
destinations and notes are erased and unpaid purchases cancelled; the
remaining coins and earnings are forfeited with a `closure` entry and the
account row is deleted. Postings keep their account names, so the closed
account stays auditable by ID. Once identity has erased the account the
ledger refuses every new movement naming it with `ACCOUNT_CLOSED`, and a
refund to or from it with `REFUND_IMPOSSIBLE`, whether or not the consumer
has run; a retry of an earlier movement is still answered as a retry.

### Roles

`moderator`: payout queue, review and settlement, `GetUserWallet`,
`ListUserLedgerEntries`. `admin`: the same plus `AdjustBalance`,
`ListAdjustments` and coin packages. Staff cannot review their own payout
(`SELF_REVIEW`), admins cannot adjust their own balance (`SELF_ADJUSTMENT`),
and no money goes to a suspended account: its payout can be rejected but not
approved or paid (`ACCOUNT_SUSPENDED`).

## For other domains

`tokuly_wallet::ledger` (each call is its own transaction): `spend`,
`transfer` (payer to recipient earnings, with the platform fee), `refund`,
`grant`, `balance`, and `transfer_to_hidden_recipient`. `Wallet` adds
`transfer_with_fee`, `transfer_with_fee_hiding_recipient` and
`platform_fee_percent`: take the fee from these rather than hard-coding it.
The wallet's own operations use `ledger_tx` on the caller's transaction, so a
purchase, payout or adjustment commits with its entry.

Rules for callers:

- **Idempotency.** A key names one movement: its kind, payer, recipient and
  amount. Repeating the call returns the original entry (`applied: false`).
  Using the key for anything else fails with `IDEMPOTENCY_KEY_REUSED` and moves
  nothing. A retry of a movement refunded since fails with `ENTRY_REFUNDED`:
  the coins are back, treat it as not paid. Build keys from the ID of the thing
  paid for, prefixed with your own reason (`live.gift:<id>`) to stay clear of
  the wallet's own keys, and when a price can change between attempts retry
  with the first attempt's amount.
- **`reason`** is `<domain>.<thing>[.<detail>]`. History wording comes from the
  first segment (`live` is a live gift, `stamp` a stamp pack; see
  `crates/wallet/src/describe.rs`); anything else gets a generic line, so new
  reasons need no wallet change.
- **`memo`** is returned to clients as `LedgerEntry.memo_json` to **both**
  parties of a transfer: put IDs for deep links there, nothing private.
- **Hiding the recipient.** When the payer must not learn who is paid (a gift
  to a channel pays its owner, and a channel does not say who runs it) use
  `transfer_with_fee_hiding_recipient` / `transfer_to_hidden_recipient`. The
  entry remembers the hidden party: the payer's history, balance push and data
  export carry no counterpart and `counterpart_hidden`, and so does a refund.
  The recipient sees the payer as usual and staff see both parties. A staff
  member who is the payer reads their own wallet like any payer, and once they
  paid a hidden recipient every other wallet is refused to them
  (`HIDDEN_PARTY`), because refusing only the account they paid would name it;
  another staff member looks into wallets for them. Say in `memo` what was
  paid.
- A transfer past the payer's monthly limit fails with
  `SPENDING_LIMIT_REACHED` and moves nothing. Pass it on unchanged: it is the
  payer's own limit and says nothing about the recipient. A spend is not
  limited.

Payment providers: implement `tokuly_wallet::PaymentProvider`
(`create_checkout`, `confirm`, `cancel_checkout`), register with
`Wallet::add_payment_provider` (the first is the default) and report webhook
results with `Wallet::settle_purchase(provider, reference, state)`.

## Events

Emitted: `wallet.balance.changed` (`tokuly_wallet::events::BalanceChanged`:
user, coins and earnings right after the entry, entry ID, reason) — once per
user whose balance an entry changed, in the transaction of the entry, actor
that user. Not for `payout_settlement` and `closure` entries.

Consumed (durable consumer `wallet`, `Wallet::spawn_workers`):

- `wallet.balance.changed` — pushes `WalletEvent.balance_changed` to the user's
  devices; if the entry put coins in through someone else's action, requests a
  `wallet.received` notification, at most once per entry and recipient.
- `identity.user.deleted` — closes the wallet as above.

## Realtime

`WalletEvent`, always user-scoped: `balance_changed` (any entry changed the
balance; clients keep the `Balance` with the highest `revision` whatever path
it arrived by), `purchase_updated` (completed, failed, cancelled or expired)
and `payout_updated` (approved, rejected, paid or cancelled).

## Notifications

| Kind | Recipient | When |
|---|---|---|
| `wallet.received` | recipient of a transfer (actor: the sender) | coins arrived in earnings (gift, stamp sale); collapsed per reason and sender |
| `wallet.received` | payer | a spend or transfer was refunded |
| `wallet.received` | user | an admin adjustment added coins or earnings |
| `wallet.purchase` | buyer | a purchase completed; inbox only when the buyer's own request completed it, inbox + push when a webhook or the expiry check did |
| `wallet.payout` | requester | request approved, rejected (with the reason) or paid |

Purchases, the daily bonus, money leaving and the user's own payout requests
produce no `wallet.received`.

## Background work

`Wallet::spawn_workers` runs the consumer and timers; there are no named jobs.

- Every minute — purchases past their expiry: ask the provider one last time,
  then complete, fail or expire them (an unreachable provider is retried for a
  day first); then void the checkouts of unpaid purchases the provider could not
  void when they closed.
- Hourly — erase the encrypted destination of payout requests closed long ago;
  prune the notice markers.

## Registrations

- Analytics events `wallet.purchase` (value = coins granted) and
  `wallet.daily_bonus`.
- Exporter `wallet`.

## Settings

`TOKULY_WALLET_*`: the development provider switch (default on unless
`TOKULY_ENV=production`), platform fee percent, the daily bonus ladder, payout
minimum, currency and rate, purchase lifetime and the minors' monthly limit
(not console-editable). Defaults are in `tokuly.example.toml`.
