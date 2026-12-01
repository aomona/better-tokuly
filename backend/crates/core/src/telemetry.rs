//! Logging and tracing setup.
//!
//! Logs go to stdout (pretty for humans, JSON for collectors). When an OTLP
//! endpoint is configured, spans and metrics are also exported to it (the
//! bundled Grafana LGTM stack in the `observability` compose profile);
//! metrics can go to an OTLP/HTTP endpoint of their own instead (Prometheus
//! in the `monitoring` profile, docs/operate/monitoring.md).
use opentelemetry::{KeyValue, trace::TracerProvider as _};
use opentelemetry_otlp::WithExportConfig as _;
use opentelemetry_sdk::{Resource, metrics::SdkMeterProvider, trace::SdkTracerProvider};
use tracing_subscriber::{EnvFilter, Layer as _, layer::SubscriberExt as _, util::SubscriberInitExt as _};

use crate::config::Config;

/// Keeps the exporters alive; flushes pending spans and metrics on drop.
pub struct TelemetryGuard {
    provider: Option<SdkTracerProvider>,
    meters: Option<SdkMeterProvider>,
}

impl Drop for TelemetryGuard {
    fn drop(&mut self) {
        if let Some(provider) = self.provider.take() {
            let _ = provider.shutdown();
        }
        if let Some(meters) = self.meters.take() {
            let _ = meters.shutdown();
        }
    }
}

/// Exports the metrics recorded through `opentelemetry::global::meter`: over
/// OTLP/HTTP to `otlp_metrics_endpoint` when set (Prometheus 3 takes this),
/// else over gRPC with the traces. `None` when neither is set.
fn meter_provider(cfg: &Config, resource: Resource) -> Option<SdkMeterProvider> {
    let exporter = if !cfg.otlp_metrics_endpoint.is_empty() {
        opentelemetry_otlp::MetricExporter::builder()
            .with_http()
            .with_endpoint(cfg.otlp_metrics_endpoint.clone())
            .build()
    } else if !cfg.otlp_endpoint.is_empty() {
        opentelemetry_otlp::MetricExporter::builder().with_tonic().with_endpoint(cfg.otlp_endpoint.clone()).build()
    } else {
        return None;
    };
    match exporter {
        Ok(exporter) => {
            let provider = SdkMeterProvider::builder().with_periodic_exporter(exporter).with_resource(resource).build();
            opentelemetry::global::set_meter_provider(provider.clone());
            Some(provider)
        }
        Err(e) => {
            eprintln!("telemetry: OTLP metrics disabled ({e})");
            None
        }
    }
}

/// What every span and metric of this process carries: the service, and the
/// instance (the container's host name) so that two replicas stay apart.
fn resource(service: &str) -> Resource {
    let builder = Resource::builder().with_service_name(service.to_owned());
    match std::env::var("HOSTNAME") {
        Ok(host) if !host.is_empty() => builder.with_attribute(KeyValue::new("service.instance.id", host)).build(),
        _ => builder.build(),
    }
}

/// Installs the global tracing subscriber. `service` names this process in
/// traces, e.g. `tokuly-api`.
pub fn init(cfg: &Config, service: &str) -> TelemetryGuard {
    let filter = EnvFilter::try_from_default_env().unwrap_or_else(|_| {
        EnvFilter::new("info,tokuly=debug,tokuly_core=debug,sqlx=warn,async_nats=warn,hyper=warn,h2=warn,aws_smithy_runtime=warn,aws_sdk_s3=warn")
    });

    let fmt_layer = if cfg.log_format == "json" {
        tracing_subscriber::fmt::layer().json().with_current_span(true).boxed()
    } else {
        tracing_subscriber::fmt::layer().compact().with_target(true).boxed()
    };

    let mut provider = None;
    let otel_layer = if cfg.otlp_endpoint.is_empty() {
        None
    } else {
        match opentelemetry_otlp::SpanExporter::builder().with_tonic().with_endpoint(cfg.otlp_endpoint.clone()).build()
        {
            Ok(exporter) => {
                let tracer_provider =
                    SdkTracerProvider::builder().with_batch_exporter(exporter).with_resource(resource(service)).build();
                let tracer = tracer_provider.tracer("tokuly");
                provider = Some(tracer_provider);
                Some(tracing_opentelemetry::layer().with_tracer(tracer))
            }
            Err(e) => {
                eprintln!("telemetry: OTLP exporter disabled ({e})");
                None
            }
        }
    };

    let meters = meter_provider(cfg, resource(service));

    tracing_subscriber::registry().with(filter).with(fmt_layer).with(otel_layer).init();
    TelemetryGuard { provider, meters }
}
