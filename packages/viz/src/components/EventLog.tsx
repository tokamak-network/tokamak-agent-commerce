import React from "react";
import { LogEvent } from "../data/load-logs.ts";

const CATEGORY_COLORS: Record<string, string> = {
  register: "#4a9eff",
  message: "#8888a0",
  feedback: "#ffa94a",
  payment: "#4ae08a",
  validation: "#c084fc",
};

export default function EventLog({ events }: { events: LogEvent[] }) {
  return (
    <div style={{ padding: "24px", overflowY: "auto", height: "100%" }}>
      <h2 style={{ fontSize: "14px", marginBottom: "16px", color: "var(--text-secondary)" }}>
        Event Log ({events.length} events)
      </h2>
      <table
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: "12px",
        }}
      >
        <thead>
          <tr style={{ borderBottom: "1px solid var(--border)" }}>
            {["#", "Type", "Category", "From", "To", "Action", "Tx Hash"].map(
              (h) => (
                <th
                  key={h}
                  style={{
                    textAlign: "left",
                    padding: "8px 12px",
                    color: "var(--text-secondary)",
                    fontWeight: 500,
                  }}
                >
                  {h}
                </th>
              )
            )}
          </tr>
        </thead>
        <tbody>
          {events.map((e, i) => (
            <tr
              key={i}
              style={{
                borderBottom: "1px solid var(--border)",
                transition: "background 0.1s",
              }}
              onMouseEnter={(ev) =>
                (ev.currentTarget.style.background = "var(--bg-secondary)")
              }
              onMouseLeave={(ev) =>
                (ev.currentTarget.style.background = "transparent")
              }
            >
              <td style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>{i + 1}</td>
              <td style={{ padding: "8px 12px" }}>
                <span
                  style={{
                    padding: "2px 6px",
                    borderRadius: "4px",
                    fontSize: "10px",
                    background: e.type === "onchain" ? "rgba(74, 224, 138, 0.15)" : "rgba(136, 136, 160, 0.15)",
                    color: e.type === "onchain" ? "var(--accent-green)" : "var(--text-secondary)",
                  }}
                >
                  {e.type}
                </span>
              </td>
              <td style={{ padding: "8px 12px" }}>
                <span style={{ color: CATEGORY_COLORS[e.category] || "var(--text-primary)" }}>
                  {e.category}
                </span>
              </td>
              <td style={{ padding: "8px 12px", fontWeight: 500 }}>{e.from}</td>
              <td style={{ padding: "8px 12px", color: "var(--text-secondary)" }}>{e.to || "-"}</td>
              <td style={{ padding: "8px 12px" }}>{e.action}</td>
              <td style={{ padding: "8px 12px", fontFamily: "monospace", color: "var(--text-secondary)" }}>
                {e.txHash ? e.txHash.slice(0, 14) + "..." : "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
