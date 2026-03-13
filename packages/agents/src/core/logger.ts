import fs from "fs";
import path from "path";

export interface LogEvent {
  timestamp: number;
  type: "onchain" | "offchain";
  category: "register" | "message" | "feedback" | "payment" | "validation";
  from: string;
  to?: string;
  action: string;
  details: Record<string, unknown>;
  txHash?: string;
}

export class Logger {
  private events: LogEvent[] = [];
  private outputPath: string;

  constructor(outputPath?: string) {
    this.outputPath = outputPath ?? path.join(process.cwd(), "events.json");
  }

  log(event: Omit<LogEvent, "timestamp">): void {
    const full: LogEvent = { ...event, timestamp: Date.now() };
    this.events.push(full);
    const label = event.txHash ? ` [tx: ${event.txHash.slice(0, 10)}...]` : "";
    console.log(
      `[${event.type}] ${event.category} | ${event.from}${event.to ? " → " + event.to : ""} | ${event.action}${label}`
    );
  }

  flush(): string {
    const data = JSON.stringify(this.events, null, 2);
    fs.writeFileSync(this.outputPath, data);
    console.log(`\nWrote ${this.events.length} events to ${this.outputPath}`);
    return this.outputPath;
  }

  getEvents(): LogEvent[] {
    return [...this.events];
  }
}
