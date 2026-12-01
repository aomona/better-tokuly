# Declaring a setting

How a domain's setting becomes a key of `tokuly.toml`, a row of the staff console's settings page and an
entry of `tokuly.example.toml`. Nothing but the argument and its section is written by hand
(`tokuly_core::settings`). What an operator sets is in
[`docs/operate/configuration.md`](../../operate/configuration.md).

## The argument

A domain's settings are a `#[derive(clap::Args)]` struct with a `Default` impl (`crates/identity/src/config.rs`),
flattened into the server's command line. A setting is one `#[arg]` field with:

- `env = "TOKULY_<DOMAIN>_<NAME>"` and a `long` flag. The key is the variable without `TOKULY_` and the
  section prefix: `TOKULY_MEDIA_MAX_VIDEO_HOURS` is `[media] max_video_hours`.
- A doc comment: its description in the console and the example file (`every_setting_has_a_description`).
- A typed value: `bool` with `action = clap::ArgAction::Set` (never a bare flag), integers, `f64`, text, or a
  list with `value_delimiter = ','`; `value_parser = [..]` gives the console a choice.
- `hide_env_values = true` for anything secret (keys, passwords, tokens, URLs with credentials): the console
  then only writes it and shows the last four characters, and the export leaves it out
  (`credentials_are_secrets` checks the obvious names).

All domain configs share one command line, so argument IDs are unique across domains: give a field whose
name could collide an explicit `id = "<domain>_<field>"` (`command_line_is_consistent` catches clashes).

## What the console may change

The console changes only the keys a domain lists in `<YourConfig>::CONSOLE_EDITABLE`, next to the struct.
The list is an allowlist so that a new setting starts out of the console and can never open a hole in it,
because an admin account is one password away from the console. List limits, quotas, retention, intervals,
feature tuning and texts. Never list:

- addresses the server talks to or is reached at, and origins or proxies it trusts;
- egress and SSRF switches (`*_allow_loopback`, `*_allow_private`, `*_allow_insecure`, allowed host lists);
- what the server executes or writes to (executable paths, directories);
- infrastructure names and credentials, and the server's identity with other services (OAuth clients, push
  keys);
- protections and money: the rate limits switch, the minimum age, fees, exchange rates, coin rewards;
- privacy floors (minimum group sizes of anonymous or aggregate features).

`the_console_edits_only_what_domains_allow` names the dangerous keys that must stay out.

## The section

What clap does not know goes on the section's `SectionSpec` in `crates/server/src/settings.rs`:

- `.editable(YourConfig::CONSOLE_EDITABLE)`: the allowlist above.
- `.live(&["key", ..])`: the domain reads the value per use through
  `core.settings.current::<YourConfig>("section")` (see `Media::live`), so a console change applies at once.
  Everything else applies on restart, and the console says so.
- `.managed(&[(prefix, path)])`: keys edited on a screen of their own, which the settings page links to.
- `.check(check!(YourConfig))`: the domain's `validate()`, run before a console change is saved, at start-up
  and on every reload. Console values a section fails with are set aside, so a console mistake never stops
  the server. `validate()` builds what the domain builds from its settings, without the network.
- `.empty_is_value(YourConfig::EMPTY_IS_A_VALUE)`: keys where empty means something ("no proxies", "bonus
  off"). Otherwise a set but empty variable counts as not set (`documented_empty_values_are_kept`).

## Precedence

Highest first: command line and environment, `tokuly.toml` (`TOKULY_CONFIG`), the console, the default.

## The example file

After adding or changing a setting, regenerate it from the repository root
(`the_example_file_is_current` fails until it matches; a failed build leaves the old file):

```sh
cargo run --manifest-path backend/Cargo.toml -p tokuly-server -- config example > tokuly.example.toml.new && mv tokuly.example.toml.new tokuly.example.toml
```
