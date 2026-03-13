import { ethers } from "ethers";
import { AgentBase, AgentConfig } from "../core/agent-base.js";
import { AgentMessage } from "../core/message-bus.js";

export class PaymentAgent extends AgentBase {
  private merchantAddress: string;

  constructor(
    config: Omit<AgentConfig, "name" | "role">,
    merchantAddress: string
  ) {
    super({ ...config, name: "PaymentAgent", role: "payment-processor" });
    this.merchantAddress = merchantAddress;
  }

  async handleMessage(msg: AgentMessage): Promise<void> {
    if (msg.action === "process-payment") {
      const { orderId, item, amount, currency } = msg.payload as {
        orderId: string;
        item: string;
        amount: number;
        currency: string;
      };

      console.log(`PaymentAgent: Processing payment of ${amount} ${currency} for "${item}"`);

      // Actual ETH transfer on local network
      const tx = await this.signer.sendTransaction({
        to: this.merchantAddress,
        value: ethers.parseEther(amount.toString()),
      });
      const receipt = await tx.wait();

      this.logger.log({
        type: "onchain",
        category: "payment",
        from: this.name,
        to: "merchant",
        action: `paid ${amount} ${currency} for ${item}`,
        details: { orderId, item, amount, currency, merchantAddress: this.merchantAddress },
        txHash: receipt!.hash,
      });

      console.log(`PaymentAgent: Payment sent! tx: ${receipt!.hash}`);

      // Notify OrderAgent
      this.sendMessage("OrderAgent", "response", "payment-confirmed", {
        orderId,
        txHash: receipt!.hash,
        amount,
        currency,
      });
    }
  }
}
