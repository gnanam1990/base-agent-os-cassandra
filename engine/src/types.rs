use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum Side {
    Yes,
    No,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WhaleSignature {
    pub wallet: String,
    pub realized_pnl_usd: f64,
    pub position_size_usd: f64,
    pub position_count_30d: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Signal {
    pub id: String,
    pub market_id: String,
    pub question: String,
    pub side: Side,
    pub entry_price: f64,
    pub target_price: f64,
    pub confidence: u8,
    pub reasoning: String,
    pub whale_signature: Option<WhaleSignature>,
    pub expires_at: u64,
    pub hedged_on_base: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WhaleAction {
    pub wallet: String,
    pub market_id: String,
    pub asset_id: String,
    pub frame_type: String,
    pub timestamp: u64,
    pub whale_score: WhaleSignature,
    pub raw: serde_json::Value,
}
