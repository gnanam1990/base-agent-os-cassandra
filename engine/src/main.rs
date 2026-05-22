use anyhow::Result;
use cassandra_engine::bus::Bus;
use cassandra_engine::classifier::{classify, build_signal};
use cassandra_engine::sim::passes_gate;
use cassandra_engine::types::WhaleAction;
use clap::Parser;
use tracing::{info, warn, error};

#[derive(Parser, Debug)]
struct Cli {
    #[arg(long, default_value = "redis://localhost:6379/0")]
    redis_url: String,
    #[arg(long, default_value = "engine-1")]
    consumer_id: String,
}

#[tokio::main]
async fn main() -> Result<()> {
    tracing_subscriber::fmt().json().with_env_filter("cassandra_engine=info").init();
    let cli = Cli::parse();
    info!(redis_url = %cli.redis_url, "engine starting");

    let mut bus = Bus::connect(&cli.redis_url).await?;

    loop {
        let entries = match bus.xread("cassandra:whale-actions", "cassandra-engine", &cli.consumer_id, 10, 5000).await {
            Ok(e) => e,
            Err(e) => { error!(err = %e, "xread failed"); tokio::time::sleep(std::time::Duration::from_secs(2)).await; continue; }
        };

        for (id, fields) in entries {
            if let Err(e) = process_entry(&mut bus, &id, &fields).await {
                warn!(err = %e, entry = %id, "process failed");
            }
            let _ = bus.xack("cassandra:whale-actions", "cassandra-engine", &id).await;
        }
    }
}

async fn process_entry(bus: &mut Bus, _id: &str, fields: &std::collections::HashMap<String, String>) -> Result<()> {
    let raw_str = fields.get("raw").map(String::as_str).unwrap_or("{}");
    let raw: serde_json::Value = serde_json::from_str(raw_str)?;
    let whale_score_str = fields.get("whale_score").map(String::as_str).unwrap_or("{}");
    let whale_score: cassandra_engine::types::WhaleSignature = serde_json::from_str(whale_score_str)?;

    let action = WhaleAction {
        wallet: fields.get("wallet").cloned().unwrap_or_default(),
        market_id: fields.get("market_id").cloned().unwrap_or_default(),
        asset_id: fields.get("asset_id").cloned().unwrap_or_default(),
        frame_type: fields.get("frame_type").cloned().unwrap_or_default(),
        timestamp: fields.get("timestamp").and_then(|s| s.parse().ok()).unwrap_or_default(),
        whale_score,
        raw,
    };

    let bucket = classify(&action);
    if let Some(signal) = build_signal(&action, bucket) {
        if passes_gate(&signal, bucket.as_str()) {
            let signal_json = serde_json::to_string(&signal)?;
            bus.xadd("cassandra:signals", [
                ("id", signal.id.clone()),
                ("payload", signal_json),
            ]).await?;
            info!(signal_id = %signal.id, bucket = bucket.as_str(), "signal emitted");
        }
    }
    Ok(())
}
