//! Background work of the federation domain (worker processes only).
use std::time::Duration;

use tokuly_core::{
    events::{self, ConsumeOptions},
    jobs::JobOptions,
};

use crate::{
    Federation, cleanup,
    delivery::{DELIVER_JOB, DeliverJob},
    publishing, reports,
};

/// How often deliveries whose retry is due are queued.
const SWEEP_INTERVAL: Duration = Duration::from_secs(15);
const HOUSEKEEPING_INTERVAL: Duration = Duration::from_secs(3600);

impl Federation {
    /// Starts the consumers of the notes events and of account deletions,
    /// the delivery job, the retry sweep and housekeeping.
    pub fn spawn_workers(&self) {
        let core = &self.core;

        let federation = self.clone();
        let (bus, cancel) = (core.bus.clone(), core.shutdown.clone());
        tokio::spawn(async move {
            events::consume(
                bus,
                "federation-notes",
                publishing::NOTE_TOPICS,
                ConsumeOptions::default(),
                cancel,
                move |event| {
                    let federation = federation.clone();
                    async move { federation.on_note_event(&event).await }
                },
            )
            .await;
        });

        let federation = self.clone();
        let (bus, cancel) = (core.bus.clone(), core.shutdown.clone());
        tokio::spawn(async move {
            events::consume(
                bus,
                "federation-accounts",
                cleanup::ACCOUNT_TOPICS,
                ConsumeOptions::default(),
                cancel,
                move |event| {
                    let federation = federation.clone();
                    async move { federation.on_account_event(&event).await }
                },
            )
            .await;
        });

        let federation = self.clone();
        let (bus, cancel) = (core.bus.clone(), core.shutdown.clone());
        tokio::spawn(async move {
            events::consume(
                bus,
                "federation-moderation",
                reports::MODERATION_TOPICS,
                ConsumeOptions::default(),
                cancel,
                move |event| {
                    let federation = federation.clone();
                    async move { federation.on_moderation_event(&event).await }
                },
            )
            .await;
        });

        let federation = self.clone();
        let (bus, cancel) = (core.bus.clone(), core.shutdown.clone());
        tokio::spawn(async move {
            events::consume(
                bus,
                "federation-reports",
                reports::REPORT_TOPICS,
                ConsumeOptions::default(),
                cancel,
                move |event| {
                    let federation = federation.clone();
                    async move { federation.on_report_event(&event).await }
                },
            )
            .await;
        });

        let federation = self.clone();
        tokio::spawn(async move {
            let options = JobOptions { concurrency: 16, lease: federation.delivery_lease(), max_deliver: 3 };
            let handler = federation.clone();
            federation
                .core
                .jobs
                .run(DELIVER_JOB, options, federation.core.shutdown.clone(), move |job: DeliverJob| {
                    let federation = handler.clone();
                    async move { federation.deliver(job.delivery_id).await.map(|_| ()) }
                })
                .await;
        });

        let federation = self.clone();
        tokio::spawn(async move {
            let mut sweep = tokio::time::interval(SWEEP_INTERVAL);
            let mut housekeeping = tokio::time::interval(HOUSEKEEPING_INTERVAL);
            loop {
                tokio::select! {
                    _ = federation.core.shutdown.cancelled() => break,
                    _ = sweep.tick() => {
                        if let Err(e) = federation.queue_due_deliveries().await {
                            tracing::warn!(error = %e, "federation retry sweep failed");
                        }
                        if let Err(e) = federation.report_waiting_deliveries().await {
                            tracing::debug!(error = %e, "federation delivery queue not measured");
                        }
                    }
                    _ = housekeeping.tick() => {
                        if let Err(e) = federation.purge().await {
                            tracing::warn!(error = %e, "federation cleanup failed");
                        }
                    }
                }
            }
        });
    }
}
