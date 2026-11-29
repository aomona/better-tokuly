//! `FederationService`: the owner's side, thin handlers over `accounts`, `inbox` and `following`.
use std::time::Duration;

use connectrpc::{RequestContext, ServiceRequest, ServiceResult};
use tokuly_core::prelude::*;
use tokuly_proto::federation::*;

use crate::Federation;

/// Reads one account may make per minute.
const READS_PER_MINUTE: u32 = 120;
/// Followers removed per hour (each tells another server).
const REMOVALS_PER_HOUR: u32 = 120;

#[derive(sqlx::FromRow)]
struct FollowerRow {
    id: Uuid,
    created_at: Time,
    uri: String,
    host: String,
    username: String,
    display_name: String,
    profile_url: String,
}

impl Federation {
    async fn limit_reads(&self, user_id: Uuid) -> AppResult<()> {
        self.core
            .cache
            .rate_limit(&format!("federation:reads:{user_id}"), READS_PER_MINUTE, Duration::from_secs(60))
            .await
    }
}

impl FederationService for Federation {
    async fn get_federation_settings(
        &self,
        ctx: RequestContext,
        _request: ServiceRequest<'_, GetFederationSettingsRequest>,
    ) -> ServiceResult<GetFederationSettingsResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.limit_reads(user_id).await?;
            ok(GetFederationSettingsResponse { settings: self.settings(user_id).await?.into(), ..Default::default() })
        })
        .await
    }

    async fn update_federation_settings(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, UpdateFederationSettingsRequest>,
    ) -> ServiceResult<UpdateFederationSettingsResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.set_enabled(user_id, request.enabled).await?;
            ok(UpdateFederationSettingsResponse {
                settings: self.settings(user_id).await?.into(),
                ..Default::default()
            })
        })
        .await
    }

    async fn rotate_federation_key(
        &self,
        ctx: RequestContext,
        _request: ServiceRequest<'_, RotateFederationKeyRequest>,
    ) -> ServiceResult<RotateFederationKeyResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.rotate_key(user_id).await?;
            ok(RotateFederationKeyResponse { settings: self.settings(user_id).await?.into(), ..Default::default() })
        })
        .await
    }

    async fn list_remote_followers(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, ListRemoteFollowersRequest>,
    ) -> ServiceResult<ListRemoteFollowersResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.limit_reads(user_id).await?;
            let page = Page::from_view(request.page.as_option(), 100);
            let before: Option<Uuid> = page.decode()?;
            let mut rows: Vec<FollowerRow> = sqlx::query_as(
                "SELECT f.id, f.created_at, a.uri, a.host, a.username, a.display_name, a.profile_url
                 FROM federation_followers f JOIN federation_remote_actors a ON a.uri = f.actor_uri
                 WHERE f.user_id = $1 AND ($2::uuid IS NULL OR f.id < $2)
                 ORDER BY f.id DESC LIMIT $3",
            )
            .bind(user_id)
            .bind(before)
            .bind(page.fetch())
            .fetch_all(&self.core.db)
            .await?;
            let info = page.finish(&mut rows, |row| row.id);
            let followers = rows
                .into_iter()
                .map(|row| RemoteFollower {
                    id: row.id.to_string(),
                    address: format!("@{}@{}", row.username, row.host),
                    actor_url: row.uri,
                    display_name: row.display_name,
                    profile_url: row.profile_url,
                    followed_at: ts(row.created_at),
                    ..Default::default()
                })
                .collect();
            ok(ListRemoteFollowersResponse { followers, page: info.into(), ..Default::default() })
        })
        .await
    }

    async fn remove_remote_follower(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, RemoveRemoteFollowerRequest>,
    ) -> ServiceResult<RemoveRemoteFollowerResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            let follower_id = parse_id(request.follower_id)
                .map_err(|_| AppError::not_found("FOLLOWER_NOT_FOUND", "no such follower"))?;
            self.core
                .cache
                .rate_limit(&format!("federation:remove:{user_id}"), REMOVALS_PER_HOUR, Duration::from_secs(3600))
                .await?;
            self.remove_follower(user_id, follower_id, request.block).await?;
            ok(RemoveRemoteFollowerResponse::default())
        })
        .await
    }

    async fn look_up_remote_account(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, LookUpRemoteAccountRequest>,
    ) -> ServiceResult<LookUpRemoteAccountResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            let requester = ctx.client().ip;
            let account = self.look_up(user_id, request.address, Some(&requester)).await?;
            ok(LookUpRemoteAccountResponse { account: account.into(), ..Default::default() })
        })
        .await
    }

    async fn follow_remote_account(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, FollowRemoteAccountRequest>,
    ) -> ServiceResult<FollowRemoteAccountResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            let requester = ctx.client().ip;
            let account = self.follow_remote(user_id, request.actor_url, Some(&requester)).await?;
            ok(FollowRemoteAccountResponse { account: account.into(), ..Default::default() })
        })
        .await
    }

    async fn unfollow_remote_account(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, UnfollowRemoteAccountRequest>,
    ) -> ServiceResult<UnfollowRemoteAccountResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.unfollow_remote(user_id, request.actor_url).await?;
            ok(UnfollowRemoteAccountResponse::default())
        })
        .await
    }

    async fn list_remote_following(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, ListRemoteFollowingRequest>,
    ) -> ServiceResult<ListRemoteFollowingResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.limit_reads(user_id).await?;
            let page = Page::from_view(request.page.as_option(), 100);
            let (accounts, info) = self.list_following(user_id, &page).await?;
            ok(ListRemoteFollowingResponse { accounts, page: info.into(), ..Default::default() })
        })
        .await
    }

    async fn block_remote_account(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, BlockRemoteAccountRequest>,
    ) -> ServiceResult<BlockRemoteAccountResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.block_remote(user_id, request.actor_url).await?;
            ok(BlockRemoteAccountResponse::default())
        })
        .await
    }

    async fn unblock_remote_account(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, UnblockRemoteAccountRequest>,
    ) -> ServiceResult<UnblockRemoteAccountResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.unblock_remote(user_id, request.actor_url).await?;
            ok(UnblockRemoteAccountResponse::default())
        })
        .await
    }

    async fn hide_remote_server(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, HideRemoteServerRequest>,
    ) -> ServiceResult<HideRemoteServerResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.set_hidden(user_id, request.host, true).await?;
            ok(HideRemoteServerResponse::default())
        })
        .await
    }

    async fn unhide_remote_server(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, UnhideRemoteServerRequest>,
    ) -> ServiceResult<UnhideRemoteServerResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.set_hidden(user_id, request.host, false).await?;
            ok(UnhideRemoteServerResponse::default())
        })
        .await
    }

    async fn list_hidden_remote_servers(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, ListHiddenRemoteServersRequest>,
    ) -> ServiceResult<ListHiddenRemoteServersResponse> {
        handle(async {
            let user_id = ctx.user_id()?;
            self.limit_reads(user_id).await?;
            let page = Page::from_view(request.page.as_option(), 100);
            let (hosts, info) = self.hidden_hosts(user_id, &page).await?;
            ok(ListHiddenRemoteServersResponse { hosts, page: info.into(), ..Default::default() })
        })
        .await
    }
}
