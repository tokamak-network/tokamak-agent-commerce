import { AgentBase, AgentConfig } from "../core/agent-base.js";
import { AgentMessage } from "../core/message-bus.js";

interface PriceResult {
  orderId: string;
  item: string;
  price: number;
  priceUsd?: number;
  currency: string;
  vendor?: string;
  rating?: number;
  deliveryDays?: number;
  comparison?: Array<{
    vendor: string;
    priceUsd: number;
    priceEth: number;
    rating: number;
    deliveryDays: number;
    score: number;
  }>;
  ethUsd?: number;
  ethPriceSource?: string;
}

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

      this.sendMessage("PriceAgent", "request", "price-check", {
        orderId,
        item,
      });
    });
  }

  async handleMessage(msg: AgentMessage): Promise<void> {
    if (msg.action === "price-result") {
      const result = msg.payload as PriceResult;
      const { orderId, item, price, currency, vendor, priceUsd, comparison } = result;

      if (vendor && priceUsd) {
        console.log(
          `OrderAgent: Best deal for "${item}" → ${vendor} at $${priceUsd} (${price} ${currency})`
        );
        if (comparison && comparison.length > 1) {
          const savings = comparison[comparison.length - 1].priceUsd - priceUsd;
          if (savings > 0) {
            console.log(`OrderAgent: Saving $${savings.toFixed(2)} vs worst option`);
          }
        }
      } else {
        console.log(`OrderAgent: Got price for "${item}": ${price} ${currency}`);
      }

      // Proceed to payment with the best price
      this.sendMessage("PaymentAgent", "request", "process-payment", {
        orderId,
        item,
        amount: price,
        currency,
        vendor,
        priceUsd,
      });
    }

    if (msg.action === "payment-confirmed") {
      const { orderId, txHash, amount, currency } = msg.payload as {
        orderId: string;
        txHash: string;
        amount: number;
        currency: string;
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
          amount,
          currency,
        });
      }
    }
  }
}
