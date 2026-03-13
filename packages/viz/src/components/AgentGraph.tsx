import React, { useMemo } from "react";
import {
  ReactFlow,
  Node,
  Edge,
  Background,
  Controls,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { LogEvent } from "../data/load-logs.ts";

const AGENT_COLORS: Record<string, string> = {
  OrderAgent: "#4a9eff",
  PriceAgent: "#4ae08a",
  PaymentAgent: "#ffa94a",
};

function AgentNode({ data }: { data: { label: string; role: string; color: string } }) {
  return (
    <div
      style={{
        padding: "16px 24px",
        background: "var(--bg-card)",
        border: `2px solid ${data.color}`,
        borderRadius: "12px",
        textAlign: "center",
        minWidth: "140px",
      }}
    >
      <div style={{ fontSize: "14px", fontWeight: 600, color: data.color }}>
        {data.label}
      </div>
      <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginTop: "4px" }}>
        {data.role}
      </div>
    </div>
  );
}

const nodeTypes = { agent: AgentNode };

export default function AgentGraph({ events }: { events: LogEvent[] }) {
  const { nodes, edges } = useMemo(() => {
    const agentNodes: Node[] = [
      {
        id: "OrderAgent",
        type: "agent",
        position: { x: 300, y: 50 },
        data: { label: "OrderAgent", role: "Orchestrator", color: AGENT_COLORS.OrderAgent },
      },
      {
        id: "PriceAgent",
        type: "agent",
        position: { x: 100, y: 280 },
        data: { label: "PriceAgent", role: "Price Oracle", color: AGENT_COLORS.PriceAgent },
      },
      {
        id: "PaymentAgent",
        type: "agent",
        position: { x: 500, y: 280 },
        data: { label: "PaymentAgent", role: "Payment Processor", color: AGENT_COLORS.PaymentAgent },
      },
    ];

    const edgeList: Edge[] = [];
    const messageEvents = events.filter((e) => e.category === "message" && e.to);
    const feedbackEvents = events.filter((e) => e.category === "feedback");

    messageEvents.forEach((e, i) => {
      const isRequest = e.action.includes("check") || e.action.includes("process");
      edgeList.push({
        id: `msg-${i}`,
        source: e.from,
        target: e.to!,
        label: e.action,
        style: { stroke: isRequest ? "#4a9eff" : "#4ae08a", strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: isRequest ? "#4a9eff" : "#4ae08a" },
        labelStyle: { fill: "var(--text-secondary)", fontSize: 10 },
        labelBgStyle: { fill: "var(--bg-primary)", fillOpacity: 0.8 },
        animated: isRequest,
      });
    });

    feedbackEvents.forEach((e, i) => {
      const targetAgentId = e.details.targetAgentId as number;
      const targetName = targetAgentId === 1 ? "OrderAgent" : targetAgentId === 2 ? "PriceAgent" : "PaymentAgent";
      edgeList.push({
        id: `fb-${i}`,
        source: e.from,
        target: targetName,
        label: `${e.details.value}/100`,
        style: { stroke: "#ffa94a", strokeWidth: 2, strokeDasharray: "5,5" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#ffa94a" },
        labelStyle: { fill: "#ffa94a", fontSize: 11, fontWeight: 600 },
        labelBgStyle: { fill: "var(--bg-primary)", fillOpacity: 0.8 },
      });
    });

    return { nodes: agentNodes, edges: edgeList };
  }, [events]);

  return (
    <div style={{ width: "100%", height: "100%" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        style={{ background: "var(--bg-primary)" }}
      >
        <Background color="var(--border)" gap={20} />
        <Controls
          style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: "8px" }}
        />
      </ReactFlow>
    </div>
  );
}
