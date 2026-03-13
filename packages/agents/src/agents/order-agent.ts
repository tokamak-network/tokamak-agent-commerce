import { AgentBase, AgentConfig } from "../core/agent-base.js";
import { AgentMessage } from "../core/message-bus.js";

export class OrderAgent extends AgentBase {
  private pendingOrders = new Map<string, { item: string; resolve: (result: unknown) => void }>();

  constructor(config: Omit<AgentConfig, "name" | "role">) {
    super({ ...config, name: "OrderAgent", role: "orchestrator" });
  }

  async placeOrder(item: string): Promise<unknown> {
    console.log(`\n${"=".repeat(50)}`);
    console.log(`OrderAgent: Received new order for "${item}"`);
    console.log(`${"=".repeat(50)}\n`);

    return new Promise((resolve) => {
      const orderId = `order-${Date.now()}`;
      this.pendingOrders.set(orderId, { item, resolve });

      // Step 1: Request price from PriceAgent
      this.sendMessage("PriceAgent", "request", "price-check", {
        orderId,
        item,
      });
    });
  }

  async handleMessage(msg: AgentMessage): Promise<void> {
    if (msg.action === "price-result") {
      const { orderId, item, price, currency } = msg.payload as {
        orderId: string;
        item: string;
        price: number;
        currency: string;
      };

      console.log(`OrderAgent: Got price for "${item}": ${price} ${currency}`);

      // Step 2: Request payment from PaymentAgent
      this.sendMessage("PaymentAgent", "request", "process-payment", {
        orderId,
        item,
        amount: price,
        currency,
      });
    }

    if (msg.action === "payment-confirmed") {
      const { orderId, txHash } = msg.payload as {
        orderId: string;
        txHash: string;
      };

      console.log(`OrderAgent: Payment confirmed for ${orderId} (tx: ${txHash.slice(0, 10)}...)`);

      const pending = this.pendingOrders.get(orderId);
      if (pending) {
        this.pendingOrders.delete(orderId);
        pending.resolve({
          orderId,
          item: pending.item,
          status: "completed",
          txHash,
        });
      }
    }
  }
}
