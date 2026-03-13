import React from "react";
import { LogEvent } from "../data/load-logs.ts";

const AGENTS = ["OrderAgent", "PriceAgent", "PaymentAgent"];
const LANE_COLORS: Record<string, string> = {
  OrderAgent: "#4a9eff",
  PriceAgent: "#4ae08a",
  PaymentAgent: "#ffa94a",
};

const TYPE_ICONS: Record<string, string> = {
  register: "ID",
  message: "MSG",
  feedback: "FB",
  payment: "PAY",
};

export default function Timeline({ events }: { events: LogEvent[] }) {
  if (events.length === 0) return <div style={{ padding: 24 }}>No events</div>;

  const minTime = events[0].timestamp;
  const maxTime = events[events.length - 1].timestamp;
  const range = maxTime - minTime || 1;

  return (
    <div style={{ padding: "24px", overflowY: "auto", height: "100%" }}>
      <h2 style={{ fontSize: "14px", marginBottom: "16px", color: "var(--text-secondary)" }}>
        Timeline
      </h2>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "120px 1fr",
          gap: "2px",
        }}
      >
        {AGENTS.map((agent) => {
          const agentEvents = events.filter(
            (e) => e.from === agent
          );
          return (
            <React.Fragment key={agent}>
              <div
                style={{
                  padding: "12px 8px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: LANE_COLORS[agent],
                  borderRight: "1px solid var(--border)",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {agent}
              </div>
              <div
                style={{
                  position: "relative",
                  height: "60px",
                  background: "var(--bg-secondary)",
                  borderRadius: "4px",
                }}
              >
                {agentEvents.map((e, i) => {
                  const left = ((e.timestamp - minTime) / range) * 90 + 2;
                  return (
                    <div
                      key={i}
                      title={`${e.action}\n${e.to ? "→ " + e.to : ""}\n${new Date(e.timestamp).toISOString()}`}
                      style={{
                        position: "absolute",
                        left: `${left}%`,
                        top: "50%",
                        transform: "translate(-50%, -50%)",
                        background: e.type === "onchain" ? LANE_COLORS[agent] : "var(--bg-card)",
                        border: `1px solid ${LANE_COLORS[agent]}`,
                        borderRadius: "4px",
                        padding: "4px 8px",
                        fontSize: "10px",
                        whiteSpace: "nowrap",
                        cursor: "pointer",
                        zIndex: 1,
                      }}
                    >
                      {TYPE_ICONS[e.category] || "?"} {e.action.split(" ")[0]}
                    </div>
                  );
                })}
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Arrow connections for messages */}
      <div style={{ marginTop: "24px" }}>
        <h3 style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: "8px" }}>
          Message Flow
        </h3>
        {events
          .filter((e) => e.category === "message")
          .map((e, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "4px 0",
                fontSize: "12px",
              }}
            >
              <span style={{ color: LANE_COLORS[e.from] || "var(--text-primary)", fontWeight: 600 }}>
                {e.from}
              </span>
              <span style={{ color: "var(--text-secondary)" }}>→</span>
              <span style={{ color: LANE_COLORS[e.to!] || "var(--text-primary)", fontWeight: 600 }}>
                {e.to}
              </span>
              <span style={{ color: "var(--text-secondary)" }}>{e.action}</span>
            </div>
          ))}
      </div>
    </div>
  );
}
