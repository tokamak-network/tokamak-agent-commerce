import { EventEmitter } from "events";

export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  type: "request" | "response" | "feedback";
  action: string;
  payload: Record<string, unknown>;
  timestamp: number;
}

export class MessageBus {
  private emitter = new EventEmitter();
  private history: AgentMessage[] = [];

  send(msg: Omit<AgentMessage, "id" | "timestamp">): AgentMessage {
    const full: AgentMessage = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
    };
    this.history.push(full);
    this.emitter.emit(msg.to, full);
    this.emitter.emit("*", full);
    return full;
  }

  subscribe(agentName: string, handler: (msg: AgentMessage) => void): void {
    this.emitter.on(agentName, handler);
  }

  onAll(handler: (msg: AgentMessage) => void): void {
    this.emitter.on("*", handler);
  }

  getHistory(): AgentMessage[] {
    return [...this.history];
  }
}
