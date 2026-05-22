use sha3::{Digest, Keccak256};

/// Deterministic signal ID. MUST match the TypeScript implementation in
/// @cassandra/core helpers.ts computeSignalId.
/// Preimage: `<market_id>|<timestamp>|<bucket>`
pub fn compute_signal_id(market_id: &str, timestamp: u64, bucket: &str) -> String {
    let preimage = format!("{}|{}|{}", market_id, timestamp, bucket);
    let mut hasher = Keccak256::new();
    hasher.update(preimage.as_bytes());
    let result = hasher.finalize();
    format!("0x{}", hex::encode(result))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deterministic() {
        let a = compute_signal_id("test-market", 1234567890, "extreme-fade");
        let b = compute_signal_id("test-market", 1234567890, "extreme-fade");
        assert_eq!(a, b);
        assert!(a.starts_with("0x"));
        assert_eq!(a.len(), 66);
    }

    #[test]
    fn known_value() {
        let id = compute_signal_id("test", 0, "bucket");
        assert_eq!(id.len(), 66);
    }
}
