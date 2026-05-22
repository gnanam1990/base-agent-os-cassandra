"use client";

import { useState } from "react";

export default function SignalPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [signal, setSignal] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const unlock = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/signals/latest");
      if (res.ok) {
        const data = await res.json();
        setSignal(data);
        setUnlocked(true);
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <main style={{ background: "#000", color: "#fff", minHeight: "100vh", padding: "2rem", fontFamily: "monospace" }}>
      <a href="/" style={{ color: "#00ff88", textDecoration: "none" }}>← Back</a>
      <h1 style={{ color: "#00ff88", fontSize: "1.5rem", marginTop: "1rem" }}>Latest Signal</h1>

      {!unlocked ? (
        <div style={{ marginTop: "2rem", textAlign: "center" }}>
          <p style={{ color: "#888", marginBottom: "1rem" }}>Pay 0.5 USDC to unlock the latest signal</p>
          <button
            onClick={unlock}
            disabled={loading}
            style={{
              background: "#00ff88",
              color: "#000",
              padding: "1rem 2rem",
              borderRadius: "0.5rem",
              border: "none",
              fontSize: "1.125rem",
              fontWeight: "bold",
              cursor: loading ? "wait" : "pointer",
            }}
          >
            {loading ? "Loading..." : "Unlock Signal"}
          </button>
        </div>
      ) : signal ? (
        <div style={{ marginTop: "2rem" }}>
          <div style={{ background: "#111", padding: "1.5rem", borderRadius: "0.5rem", border: "1px solid #333" }}>
            <p style={{ color: "#888", margin: 0 }}>Market</p>
            <p style={{ color: "#fff", fontSize: "1.125rem", margin: "0.25rem 0 1rem" }}>{signal.question || signal.market_id}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "1rem" }}>
              <div>
                <p style={{ color: "#888", margin: 0 }}>Side</p>
                <p style={{ color: signal.side === "YES" ? "#00ff88" : "#ff3333", fontSize: "1.5rem", fontWeight: "bold", margin: "0.25rem 0 0" }}>{signal.side}</p>
              </div>
              <div>
                <p style={{ color: "#888", margin: 0 }}>Confidence</p>
                <p style={{ color: "#00ff88", fontSize: "1.5rem", fontWeight: "bold", margin: "0.25rem 0 0" }}>{signal.confidence}%</p>
              </div>
              <div>
                <p style={{ color: "#888", margin: 0 }}>Entry Price</p>
                <p style={{ color: "#fff", fontSize: "1.5rem", fontWeight: "bold", margin: "0.25rem 0 0" }}>{signal.entry_price}</p>
              </div>
              <div>
                <p style={{ color: "#888", margin: 0 }}>Target Price</p>
                <p style={{ color: "#00ff88", fontSize: "1.5rem", fontWeight: "bold", margin: "0.25rem 0 0" }}>{signal.target_price}</p>
              </div>
            </div>
            <p style={{ color: "#888", marginTop: "1rem", fontSize: "0.875rem" }}>{signal.reasoning}</p>
          </div>
        </div>
      ) : (
        <p style={{ color: "#ff3333", marginTop: "2rem" }}>No active signal available</p>
      )}
    </main>
  );
}
