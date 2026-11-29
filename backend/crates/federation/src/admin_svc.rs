//! `FederationAdminService`: what moderators decide about other servers
//! (see [`crate::instances`]).
use std::time::Duration;

use connectrpc::{RequestContext, ServiceRequest, ServiceResult};
use tokuly_core::prelude::*;
use tokuly_proto::federation::*;

use crate::{Federation, instances::Policy};

/// The role every RPC here needs.
const MODERATOR: &str = "moderator";
/// Decisions one moderator may make per hour (each may cut a server off).
const DECISIONS_PER_HOUR: u32 = 60;

fn moderator(ctx: &RequestContext) -> AppResult<Uuid> {
    Ok(ctx.require_role(MODERATOR)?.user_id)
}

impl FederationAdminService for Federation {
    async fn list_instances(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, ListInstancesRequest>,
    ) -> ServiceResult<ListInstancesResponse> {
        handle(async {
            moderator(&ctx)?;
            let req = request.to_owned_message();
            let policy = req.policy.map(|policy| match policy.as_known() {
                Some(InstancePolicy::INSTANCE_POLICY_SILENCE) => Policy::Silence,
                Some(InstancePolicy::INSTANCE_POLICY_LIMIT) => Policy::Limit,
                Some(InstancePolicy::INSTANCE_POLICY_SUSPEND) => Policy::Suspend,
                _ => Policy::None,
            });
            let page = Page::from_view(request.page.as_option(), 100);
            let (instances, info) = self.list_instances(policy, &req.query, &page).await?;
            ok(ListInstancesResponse { instances, page: info.into(), ..Default::default() })
        })
        .await
    }

    async fn set_instance_policy(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, SetInstancePolicyRequest>,
    ) -> ServiceResult<SetInstancePolicyResponse> {
        handle(async {
            let staff_id = moderator(&ctx)?;
            self.core
                .cache
                .rate_limit(&format!("federation:decisions:{staff_id}"), DECISIONS_PER_HOUR, Duration::from_secs(3600))
                .await?;
            let policy = request.policy.as_known().unwrap_or(InstancePolicy::INSTANCE_POLICY_UNSPECIFIED);
            self.set_policy(staff_id, &ctx.client().ip, request.host, policy, request.reason).await?;
            ok(SetInstancePolicyResponse::default())
        })
        .await
    }

    async fn list_instance_actions(
        &self,
        ctx: RequestContext,
        request: ServiceRequest<'_, ListInstanceActionsRequest>,
    ) -> ServiceResult<ListInstanceActionsResponse> {
        handle(async {
            moderator(&ctx)?;
            let page = Page::from_view(request.page.as_option(), 100);
            let (actions, info) = self.instance_actions(request.host, &page).await?;
            ok(ListInstanceActionsResponse { actions, page: info.into(), ..Default::default() })
        })
        .await
    }
}
