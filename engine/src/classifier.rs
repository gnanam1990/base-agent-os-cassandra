use crate::types::{Side, Signal, WhaleAction, WhaleSignature};
use crate::id::compute_signal_id;
use serde_json::Value;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Bucket {
    ExtremeFade,
    Conviction,
    Noise,
}

impl Bucket {
    pub fn as_str(&self) -> &'static str {
        match self {
            Bucket::ExtremeFade => "extreme-fade",
            Bucket::Conviction => "conviction",
            Bucket::Noise => "noise",
        }
    }
}

pub fn classify(action: &WhaleAction) -> Bucket {
    let price = extract_price(&action.raw).unwrap_or(0.5);
    let size_usd = extract_size_usd(&action.raw).unwrap_or(0.0);

    if size_usd > 1000.0 && (price < 0.20 || price > 0.80) {
        return Bucket::ExtremeFade;
    }

    let avg_30d = if action.whale_score.position_count_30d > 0 {
        action.whale_score.realized_pnl_usd.abs() / action.whale_score.position_count_30d as f64
    } else { 0.0 };

    if avg_30d > 0.0 && size_usd > avg_30d * 0.10 && size_usd > 200.0 {
        return Bucket::Conviction;
    }

    Bucket::Noise
}

pub fn build_signal(action: &WhaleAction, bucket: Bucket) -> Option<Signal> {
    if bucket == Bucket::Noise {
        return None;
    }
    let price = extract_price(&action.raw).unwrap_or(0.5);
    let whale_side = extract_side(&action.raw).unwrap_or(Side::Yes);

    let (side, target) = match bucket {
        Bucket::ExtremeFade => (
            opposite(&whale_side),
            0.50,
        ),
        Bucket::Conviction => (
            whale_side.clone(),
            if price > 0.5 { (price * 1.5).min(0.95) } else { (price * 1.5).min(0.50) },
        ),
        _ => unreachable!(),
    };

    let confidence = score_confidence(action, bucket);

    let id = compute_signal_id(&action.market_id, action.timestamp, bucket.as_str());

    let expires_at = action.timestamp + 7 * 86400;

    Some(Signal {
        id,
        market_id: action.market_id.clone(),
        question: extract_question(&action.raw).unwrap_or_default(),
        side,
        entry_price: price,
        target_price: target,
        confidence,
        reasoning: format!("Bucket {}; whale realized PnL ${:.0}", bucket.as_str(), action.whale_score.realized_pnl_usd),
        whale_signature: Some(WhaleSignature {
            wallet: action.wallet.clone(),
            realized_pnl_usd: action.whale_score.realized_pnl_usd,
            position_size_usd: extract_size_usd(&action.raw).unwrap_or(0.0),
            position_count_30d: action.whale_score.position_count_30d,
        }),
        expires_at,
        hedged_on_base: false,
    })
}

fn score_confidence(action: &WhaleAction, bucket: Bucket) -> u8 {
    let base = match bucket {
        Bucket::ExtremeFade => 60,
        Bucket::Conviction => 70,
        _ => 0,
    };
    let pnl_boost = ((action.whale_score.realized_pnl_usd / 10000.0).min(20.0)) as i32;
    ((base + pnl_boost).clamp(0, 100)) as u8
}

fn opposite(s: &Side) -> Side { match s { Side::Yes => Side::No, Side::No => Side::Yes } }

fn extract_price(raw: &Value) -> Option<f64> {
    raw.get("price").and_then(|v| v.as_f64())
        .or_else(|| raw.get("last_trade_price").and_then(|v| v.as_f64()))
}
fn extract_size_usd(raw: &Value) -> Option<f64> {
    raw.get("size_usd").and_then(|v| v.as_f64())
        .or_else(|| raw.get("size").and_then(|v| v.as_f64()))
}
fn extract_side(raw: &Value) -> Option<Side> {
    raw.get("side").and_then(|v| v.as_str()).map(|s| match s.to_uppercase().as_str() {
        "YES" => Side::Yes,
        _ => Side::No,
    })
}
fn extract_question(raw: &Value) -> Option<String> {
    raw.get("question").and_then(|v| v.as_str()).map(String::from)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn sample_action(price: f64, size: f64, side: &str, pnl: f64, count: i32) -> WhaleAction {
        WhaleAction {
            wallet: "0x1234567890123456789012345678901234567890".into(),
            market_id: "m1".into(),
            asset_id: "a1".into(),
            frame_type: "last_trade_price".into(),
            timestamp: 1_700_000_000,
            whale_score: WhaleSignature {
                wallet: "0x1234567890123456789012345678901234567890".into(),
                realized_pnl_usd: pnl,
                position_size_usd: size,
                position_count_30d: count,
            },
            raw: json!({ "price": price, "size_usd": size, "side": side }),
        }
    }

    #[test]
    fn extreme_fade_on_low_price() {
        let a = sample_action(0.15, 1500.0, "YES", 5000.0, 20);
        assert_eq!(classify(&a), Bucket::ExtremeFade);
        let sig = build_signal(&a, Bucket::ExtremeFade).unwrap();
        assert!(matches!(sig.side, Side::No));
    }

    #[test]
    fn noise_on_small_size() {
        let a = sample_action(0.5, 50.0, "YES", 5000.0, 20);
        assert_eq!(classify(&a), Bucket::Noise);
        assert!(build_signal(&a, Bucket::Noise).is_none());
    }

    #[test]
    fn conviction_when_large_relative_to_avg() {
        let a = sample_action(0.4, 5000.0, "YES", 100000.0, 20);
        assert_eq!(classify(&a), Bucket::Conviction);
    }
}
