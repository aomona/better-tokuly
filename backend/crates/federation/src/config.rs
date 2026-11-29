//! Settings of the federation domain.
use std::time::Duration;

use clap::Args;

/// Every argument has an explicit `federation_…` ID: the server flattens all
/// domains' settings into one command line, where IDs must be unique.
#[derive(Debug, Clone, PartialEq, Eq, Args)]
pub struct FederationConfig {
    /// Take part in the fediverse (ActivityPub): accounts may then turn
    /// federation on for themselves. Off: the endpoints answer 404 and
    /// nothing is delivered.
    #[arg(id = "federation_enabled", long = "federation-enabled", env = "TOKULY_FEDERATION_ENABLED", default_value_t = false, action = clap::ArgAction::Set)]
    pub enabled: bool,

    /// Seconds one request to another server may take.
    #[arg(
        id = "federation_timeout_seconds",
        long = "federation-timeout-seconds",
        env = "TOKULY_FEDERATION_TIMEOUT_SECONDS",
        default_value_t = 10
    )]
    pub timeout_seconds: u64,

    /// Attempts at one delivery before it is given up.
    #[arg(
        id = "federation_max_attempts",
        long = "federation-max-attempts",
        env = "TOKULY_FEDERATION_MAX_ATTEMPTS",
        default_value_t = 8
    )]
    pub max_attempts: i32,

    /// Seconds before the first retry of a delivery; each later one waits
    /// four times longer (at most a day).
    #[arg(
        id = "federation_retry_seconds",
        long = "federation-retry-seconds",
        env = "TOKULY_FEDERATION_RETRY_SECONDS",
        default_value_t = 60
    )]
    pub retry_seconds: i64,

    /// Followers on other servers one account may have; follows beyond are
    /// refused.
    #[arg(
        id = "federation_max_followers",
        long = "federation-max-followers",
        env = "TOKULY_FEDERATION_MAX_FOLLOWERS",
        default_value_t = 10_000
    )]
    pub max_followers: i64,

    /// Accounts on other servers one account here may follow; follows
    /// beyond are refused.
    #[arg(
        id = "federation_max_following",
        long = "federation-max-following",
        env = "TOKULY_FEDERATION_MAX_FOLLOWING",
        default_value_t = 1_000
    )]
    pub max_following: i64,

    /// Activities one other server may post to the inboxes per minute.
    #[arg(
        id = "federation_inbox_per_host_per_minute",
        long = "federation-inbox-per-host-per-minute",
        env = "TOKULY_FEDERATION_INBOX_PER_HOST_PER_MINUTE",
        default_value_t = 300
    )]
    pub inbox_per_host_per_minute: u32,

    /// Posts (Create and Update) one account on another server may send per
    /// minute; more are dropped, whatever its server's share.
    #[arg(
        id = "federation_posts_per_actor_per_minute",
        long = "federation-posts-per-actor-per-minute",
        env = "TOKULY_FEDERATION_POSTS_PER_ACTOR_PER_MINUTE",
        default_value_t = 30
    )]
    pub posts_per_actor_per_minute: u32,

    /// Posts one account on another server may send per day; more are dropped.
    #[arg(
        id = "federation_posts_per_actor_per_day",
        long = "federation-posts-per-actor-per-day",
        env = "TOKULY_FEDERATION_POSTS_PER_ACTOR_PER_DAY",
        default_value_t = 1_000
    )]
    pub posts_per_actor_per_day: u32,

    /// Development and tests: let federation reach loopback addresses on any
    /// port over `http://`. Private and link-local addresses stay refused.
    /// Refused in production.
    #[arg(id = "federation_allow_loopback", long = "federation-allow-loopback", env = "TOKULY_FEDERATION_ALLOW_LOOPBACK", default_value_t = false, action = clap::ArgAction::Set)]
    pub allow_loopback: bool,
}

impl Default for FederationConfig {
    fn default() -> Self {
        Self {
            enabled: false,
            timeout_seconds: 10,
            max_attempts: 8,
            retry_seconds: 60,
            max_followers: 10_000,
            max_following: 1_000,
            inbox_per_host_per_minute: 300,
            posts_per_actor_per_minute: 30,
            posts_per_actor_per_day: 1_000,
            allow_loopback: false,
        }
    }
}

impl FederationConfig {
    /// The settings the staff console (「サーバー設定」) may change. The
    /// switch itself and the egress guard are not among them (backend/README.md,
    /// "Declaring a setting").
    pub const CONSOLE_EDITABLE: &'static [&'static str] = &[
        "max_attempts",
        "retry_seconds",
        "max_followers",
        "max_following",
        "inbox_per_host_per_minute",
        "posts_per_actor_per_minute",
        "posts_per_actor_per_day",
    ];

    pub fn validate(&self, production: bool) -> anyhow::Result<()> {
        anyhow::ensure!(
            !(production && self.allow_loopback),
            "TOKULY_FEDERATION_ALLOW_LOOPBACK must not be set in production"
        );
        anyhow::ensure!((1..=60).contains(&self.timeout_seconds), "TOKULY_FEDERATION_TIMEOUT_SECONDS must be 1-60");
        anyhow::ensure!((1..=20).contains(&self.max_attempts), "TOKULY_FEDERATION_MAX_ATTEMPTS must be 1-20");
        anyhow::ensure!(self.retry_seconds >= 1, "TOKULY_FEDERATION_RETRY_SECONDS must be at least 1");
        anyhow::ensure!(self.max_followers >= 1, "TOKULY_FEDERATION_MAX_FOLLOWERS must be at least 1");
        anyhow::ensure!(self.max_following >= 1, "TOKULY_FEDERATION_MAX_FOLLOWING must be at least 1");
        anyhow::ensure!(
            self.inbox_per_host_per_minute >= 1,
            "TOKULY_FEDERATION_INBOX_PER_HOST_PER_MINUTE must be at least 1"
        );
        anyhow::ensure!(
            self.posts_per_actor_per_minute >= 1 && self.posts_per_actor_per_day >= 1,
            "TOKULY_FEDERATION_POSTS_PER_ACTOR_PER_MINUTE and _PER_DAY must be at least 1"
        );
        Ok(())
    }

    pub(crate) fn timeout(&self) -> Duration {
        Duration::from_secs(self.timeout_seconds)
    }

    /// The egress guard every request to another server goes through.
    pub(crate) fn policy(&self) -> tokuly_core::egress::Policy {
        tokuly_core::egress::Policy { allow_loopback: self.allow_loopback }
    }

    /// How long to wait after the `attempt`-th failed attempt (1-based).
    pub(crate) fn retry_delay(&self, attempt: i32) -> chrono::Duration {
        let factor = 4i64.saturating_pow((attempt - 1).clamp(0, 12) as u32);
        chrono::Duration::seconds(self.retry_seconds.max(1).saturating_mul(factor).min(24 * 3600))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loopback_is_refused_in_production() {
        let cfg = FederationConfig { allow_loopback: true, ..Default::default() };
        assert!(cfg.validate(false).is_ok());
        assert!(cfg.validate(true).is_err());
        assert!(FederationConfig::default().validate(true).is_ok());
    }

    #[test]
    fn retries_wait_fourfold_up_to_a_day() {
        let cfg = FederationConfig::default();
        assert_eq!(cfg.retry_delay(1).num_seconds(), 60);
        assert_eq!(cfg.retry_delay(2).num_seconds(), 240);
        assert_eq!(cfg.retry_delay(20).num_seconds(), 24 * 3600);
    }
}
