//! Who may raid a channel, and how often it may be raided (#978).
//!
//! A channel takes raids from everyone (the default), from its streamer's
//! friends only, or from nobody (`live_channel_settings.raid_policy`), and
//! at most `TOKULY_LIVE_RAIDS_RECEIVED_PER_HOUR` in an hour, counted from
//! the streams that ended by raiding it.
use buffa::Enumeration as _;
use tokuly_core::prelude::*;
use tokuly_proto::live::RaidPolicy;
use tokuly_social::graph;

/// Whose raids `channel_id` takes. A channel that never said takes everyone's.
pub async fn policy(core: &Core, channel_id: Uuid) -> AppResult<RaidPolicy> {
    let stored: Option<i32> = sqlx::query_scalar("SELECT raid_policy FROM live_channel_settings WHERE channel_id = $1")
        .bind(channel_id)
        .fetch_optional(&core.db)
        .await?;
    Ok(stored.and_then(RaidPolicy::from_i32).unwrap_or(RaidPolicy::RAID_POLICY_EVERYONE))
}

/// Keeps `policy` for the channel (`owner_id` is its streamer).
pub async fn set_policy(core: &Core, channel_id: Uuid, owner_id: Uuid, policy: RaidPolicy) -> AppResult<()> {
    sqlx::query(
        "INSERT INTO live_channel_settings (channel_id, owner_id, raid_policy) VALUES ($1, $2, $3)
         ON CONFLICT (channel_id) DO UPDATE SET raid_policy = EXCLUDED.raid_policy, updated_at = now()",
    )
    .bind(channel_id)
    .bind(owner_id)
    .bind(policy as i32)
    .execute(&core.db)
    .await?;
    Ok(())
}

/// Refuses a raid by `raider` (a streamer) into a stream of `channel_id`,
/// owned by `owner_id`, that the channel does not take: not from them
/// (`RAID_REFUSED`), or not this hour any more (`RAID_LIMIT_REACHED`).
///
/// Two raids at the same moment may both pass the count; the limit is a
/// brake on a flood, not an exact quota.
pub async fn check_incoming(
    core: &Core,
    channel_id: Uuid,
    owner_id: Uuid,
    raider: Uuid,
    per_hour: i32,
) -> AppResult<()> {
    let allowed = match policy(core, channel_id).await? {
        RaidPolicy::RAID_POLICY_NOBODY => false,
        RaidPolicy::RAID_POLICY_FRIENDS => graph::are_friends(core, owner_id, raider).await?,
        _ => true,
    };
    ensure!(allowed, precondition, "RAID_REFUSED", "this channel does not take raids from you");
    let received: i64 = sqlx::query_scalar(
        "SELECT count(*) FROM live_streams s JOIN live_streams t ON t.id = s.raid_target_id
          WHERE t.channel_id = $1 AND s.ended_at > now() - interval '1 hour'",
    )
    .bind(channel_id)
    .fetch_one(&core.db)
    .await?;
    ensure!(
        received < i64::from(per_hour),
        rate_limited,
        "RAID_LIMIT_REACHED",
        "this channel was raided as often as it takes in an hour"
    );
    Ok(())
}
