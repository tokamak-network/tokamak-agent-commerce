import React, { useEffect, useState } from "react";
import { loadEvents, LogEvent } from "./data/load-logs.ts";
import AgentGraph from "./components/AgentGraph.tsx";
import Timeline from "./components/Timeline.tsx";
import EventLog from "./components/EventLog.tsx";
import ReputationCard from "./components/ReputationCard.tsx";

type Tab = "graph" | "timeline" | "events" | "reputation";

export default function App() {
  const [events, setEvents] = useState<LogEvent[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("graph");

  useEffect(() => {
    loadEvents().then(setEvents);
  }, []);

  const tabs: { key: Tab; label: string }[] = [
    { key: "graph", label: "Agent Graph" },
    { key: "timeline", label: "Timeline" },
    { key: "events", label: "Event Log" },
    { key: "reputation", label: "Reputation" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      {/* Header */}
      <header
        style={{
          padding: "16px 24px",
          borderBottom: "1px solid var(--border)",
          display: "flex",
          alignItems: "center",
          gap: "24px",
          background: "var(--bg-secondary)",
        }}
      >
        <h1 style={{ fontSize: "16px", fontWeight: 600, whiteSpace: "nowrap" }}>
          ERC-8004 Agent Commerce
        </h1>
        <nav style={{ display: "flex", gap: "4px" }}>
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              style={{
                padding: "8px 16px",
                background: activeTab === t.key ? "var(--accent-blue)" : "transparent",
                color: activeTab === t.key ? "#fff" : "var(--text-secondary)",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontSize: "13px",
                fontFamily: "inherit",
                transition: "all 0.15s",
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <span style={{ marginLeft: "auto", fontSize: "12px", color: "var(--text-secondary)" }}>
          {events.length} events loaded
        </span>
      </header>

      {/* Content */}
      <main style={{ flex: 1, overflow: "hidden" }}>
        {activeTab === "graph" && <AgentGraph events={events} />}
        {activeTab === "timeline" && <Timeline events={events} />}
        {activeTab === "events" && <EventLog events={events} />}
        {activeTab === "reputation" && <ReputationCard events={events} />}
      </main>
    </div>
  );
}
