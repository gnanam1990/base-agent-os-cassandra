"use client";

import { useEffect, useState } from "react";

interface ReputationData {
  score_bps: number;
  total_signals: number;
  resolved_signals: number;
  cumulative_pnl_bps: number;
  win_rate_pct: number;
}

export default function Home() {
  const [data, setData] = useState<ReputationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/reputation/score")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <main style={{ background: "#000", color: "#fff", minHeight: "100vh", padding: "2rem", fontFamily: "monospace" }}>
      <h1 style={{ color: "#00ff88", fontSize: "2rem" }}>Cassandra</h1>
      <p style={{ color: "#888" }}>Polymarket → Base Alpha Pipeline</p>

      {loading ? (
        <p style={{ color: "#666" }}>Loading reputation...</p>
      ) : data ? (
        <div style={{ marginTop: "2rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "1rem" }}>
            <StatCard label="Win Rate" value={`${data.win_rate_pct.toFixed(1)}%`} color="#00ff88" />
            <StatCard label="Total Signals" value={String(data.total_signals)} color="#00ff88" />
            <StatCard label="Resolved" value={String(data.resolved_signals)} color="#00ff88" />
            <StatCard label="Cumulative PnL" value={`${data.cumulative_pnl_bps} bps`} color={data.cumulative_pnl_bps >= 0 ? "#00ff88" : "#ff3333"} />
          </div>
        </div>
      ) : (
        <p style={{ color: "#ff3333" }}>Failed to load reputation data</p>
      )}

      <div style={{ marginTop: "3rem", display: "flex", gap: "1rem" }}>
        <a
          href="/signal"
          style={{
            background: "#00ff88",
            color: "#000",
            padding: "0.75rem 1.5rem",
            borderRadius: "0.5rem",
            textDecoration: "none",
            fontWeight: "bold",
          }}
        >
          Latest Signal (0.5 USDC)
        </a>
        <button
          style={{
            background: "#333",
            color: "#fff",
            padding: "0.75rem 1.5rem",
            borderRadius: "0.5rem",
            border: "1px solid #555",
            cursor: "pointer",
          }}
        >
          Stream 1h (5 USDC)
        </button>
      </div>
    </main>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ background: "#111", padding: "1rem", borderRadius: "0.5rem", border: "1px solid #333" }}>
      <p style={{ color: "#888", fontSize: "0.875rem", margin: 0 }}>{label}</p>
      <p style={{ color, fontSize: "1.5rem", fontWeight: "bold", margin: "0.5rem 0 0" }}>{value}</p>
    </div>
  );
}
