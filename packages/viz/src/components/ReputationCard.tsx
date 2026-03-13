import React, { useMemo } from "react";
import { LogEvent } from "../data/load-logs.ts";

interface AgentRep {
  name: string;
  color: string;
  agentId: number;
  received: { from: string; value: number; tag1: string }[];
  avgScore: number;
}

const AGENT_META: Record<string, { color: string; id: number; role: string }> = {
  OrderAgent: { color: "#4a9eff", id: 1, role: "Orchestrator" },
  PriceAgent: { color: "#4ae08a", id: 2, role: "Price Oracle" },
  PaymentAgent: { color: "#ffa94a", id: 3, role: "Payment Processor" },
};

export default function ReputationCard({ events }: { events: LogEvent[] }) {
  const agents = useMemo(() => {
    const feedbacks = events.filter((e) => e.category === "feedback");

    return Object.entries(AGENT_META).map(([name, meta]): AgentRep => {
      const received = feedbacks
        .filter((e) => e.details.targetAgentId === meta.id)
        .map((e) => ({
          from: e.from,
          value: e.details.value as number,
          tag1: e.details.tag1 as string,
        }));

      const avgScore = received.length > 0
        ? received.reduce((sum, r) => sum + r.value, 0) / received.length
        : 0;

      return { name, color: meta.color, agentId: meta.id, received, avgScore };
    });
  }, [events]);

  return (
    <div style={{ padding: "24px", overflowY: "auto", height: "100%" }}>
      <h2 style={{ fontSize: "14px", marginBottom: "16px", color: "var(--text-secondary)" }}>
        Agent Reputation
      </h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
        {agents.map((agent) => (
          <div
            key={agent.name}
            style={{
              background: "var(--bg-card)",
              border: `1px solid ${agent.color}33`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: "16px", fontWeight: 600, color: agent.color }}>
                  {agent.name}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "2px" }}>
                  Agent #{agent.agentId} · {AGENT_META[agent.name].role}
                </div>
              </div>
              <div
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  color: agent.avgScore >= 90 ? "var(--accent-green)" : agent.avgScore >= 70 ? "var(--accent-orange)" : "var(--accent-red)",
                }}
              >
                {agent.avgScore > 0 ? agent.avgScore.toFixed(0) : "-"}
              </div>
            </div>

            {agent.received.length > 0 && (
              <div style={{ marginTop: "16px", borderTop: "1px solid var(--border)", paddingTop: "12px" }}>
                {agent.received.map((r, i) => (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "4px 0",
                      fontSize: "12px",
                    }}
                  >
                    <span style={{ color: "var(--text-secondary)" }}>
                      from <span style={{ color: AGENT_META[r.from]?.color || "var(--text-primary)" }}>{r.from}</span>
                    </span>
                    <span>
                      <span style={{ color: "var(--text-primary)", fontWeight: 500 }}>{r.value}</span>
                      <span style={{ color: "var(--text-secondary)" }}>/100</span>
                      <span style={{ marginLeft: "8px", color: "var(--text-secondary)", fontSize: "10px" }}>
                        {r.tag1}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}
            {agent.received.length === 0 && (
              <div style={{ marginTop: "12px", fontSize: "12px", color: "var(--text-secondary)" }}>
                No feedback received yet
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
