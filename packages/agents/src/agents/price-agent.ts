import { AgentBase, AgentConfig } from "../core/agent-base.js";
import { AgentMessage } from "../core/message-bus.js";

const CATALOG: Record<string, number> = {
  laptop: 0.05,
  phone: 0.03,
  tablet: 0.02,
  headphones: 0.01,
  keyboard: 0.005,
};

export class PriceAgent extends AgentBase {
  constructor(config: Omit<AgentConfig, "name" | "role">) {
    super({ ...config, name: "PriceAgent", role: "price-oracle" });
  }

  async handleMessage(msg: AgentMessage): Promise<void> {
    if (msg.action === "price-check") {
      const { orderId, item } = msg.payload as { orderId: string; item: string };
      const price = CATALOG[item.toLowerCase()] ?? 0.01;

      console.log(`PriceAgent: Looking up price for "${item}" → ${price} ETH`);

      // Simulate a small delay for "lookup"
      await new Promise((r) => setTimeout(r, 100));

      this.sendMessage("OrderAgent", "response", "price-result", {
        orderId,
        item,
        price,
        currency: "ETH",
      });
    }
  }
}
