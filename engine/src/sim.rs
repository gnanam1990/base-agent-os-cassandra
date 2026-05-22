use crate::types::Signal;

/// Simulator gate: queries SQLite for historical signals of the same bucket and
/// returns the estimated win rate. v1: stub that returns 0.60 (60%) for all signals
/// until we backfill historical data. Phase 2 will compute against real history.
pub fn estimate_win_rate(_signal: &Signal, _bucket: &str) -> f64 {
    0.60
}

pub const MIN_WIN_RATE: f64 = 0.55;

pub fn passes_gate(signal: &Signal, bucket: &str) -> bool {
    estimate_win_rate(signal, bucket) >= MIN_WIN_RATE
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::types::{Side, Signal};

    fn sample_signal() -> Signal {
        Signal {
            id: "0xabc".into(), market_id: "m".into(), question: "q".into(),
            side: Side::Yes, entry_price: 0.5, target_price: 0.7, confidence: 65,
            reasoning: String::new(), whale_signature: None, expires_at: 0, hedged_on_base: false,
        }
    }

    #[test]
    fn default_passes() {
        assert!(passes_gate(&sample_signal(), "extreme-fade"));
    }
}
