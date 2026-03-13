export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  type: "request" | "response" | "feedback";
  action: string;
  payload: Record<string, unknown>;
  timestamp: number;
}

type Handler = (msg: AgentMessage) => void | Promise<void>;

export class MessageBus {
  private handlers = new Map<string, Handler[]>();
  private globalHandlers: Handler[] = [];
  private history: AgentMessage[] = [];
  private queue: AgentMessage[] = [];
  private processing = false;

  send(msg: Omit<AgentMessage, "id" | "timestamp">): AgentMessage {
    const full: AgentMessage = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: Date.now(),
    };
    this.history.push(full);
    this.queue.push(full);
    this.processQueue();
    return full;
  }

  private async processQueue(): Promise<void> {
    if (this.processing) return;
    this.processing = true;

    while (this.queue.length > 0) {
      const msg = this.queue.shift()!;
      const handlers = this.handlers.get(msg.to) ?? [];
      for (const handler of handlers) {
        await handler(msg);
      }
      for (const handler of this.globalHandlers) {
        await handler(msg);
      }
    }

    this.processing = false;
  }

  subscribe(agentName: string, handler: Handler): void {
    const list = this.handlers.get(agentName) ?? [];
    list.push(handler);
    this.handlers.set(agentName, list);
  }

  onAll(handler: Handler): void {
    this.globalHandlers.push(handler);
  }

  getHistory(): AgentMessage[] {
    return [...this.history];
  }
}
