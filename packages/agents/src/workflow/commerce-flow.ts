import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { MessageBus } from "../core/message-bus.js";
import { Logger } from "../core/logger.js";
import { IDENTITY_ABI, REPUTATION_ABI } from "../core/agent-base.js";
import { OrderAgent } from "../agents/order-agent.js";
import { PriceAgent } from "../agents/price-agent.js";
import { PaymentAgent } from "../agents/payment-agent.js";

interface DeployedAddresses {
  identityRegistry: string;
  reputationRegistry: string;
  validationRegistry: string;
}

export async function runCommerceFlow(): Promise<string> {
  console.log("\n" + "=".repeat(60));
  console.log("  ERC-8004 Multi-Agent Commerce PoC");
  console.log("=".repeat(60) + "\n");

  // Load deployed addresses
  const addressesPath = path.resolve(
    import.meta.dirname,
    "..",
    "..",
    "..",
    "contracts",
    "deployed-addresses.json"
  );

  if (!fs.existsSync(addressesPath)) {
    throw new Error(`Deployed addresses not found at ${addressesPath}. Run deploy first.`);
  }

  const addresses: DeployedAddresses = JSON.parse(fs.readFileSync(addressesPath, "utf-8"));

  // Connect to local Hardhat node — use JsonRpcProvider's getSigner for proper nonce mgmt
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

  // Get signers for accounts #5, #6, #7 (avoid #0 used by deploy script)
  const signers = await Promise.all([
    provider.getSigner(5),
    provider.getSigner(6),
    provider.getSigner(7),
  ]);

  // Merchant is Account #8
  const merchantAddress = await (await provider.getSigner(8)).getAddress();

  // Setup shared infrastructure
  const bus = new MessageBus();
  const logger = new Logger();

  // Create contract instances for each signer
  function makeContracts(signer: ethers.JsonRpcSigner) {
    return {
      identityRegistry: new ethers.Contract(addresses.identityRegistry, IDENTITY_ABI, signer),
      reputationRegistry: new ethers.Contract(addresses.reputationRegistry, REPUTATION_ABI, signer),
    };
  }

  // Create agents
  const orderAgent = new OrderAgent({
    signer: signers[0],
    bus,
    logger,
    contracts: makeContracts(signers[0]),
  });

  const priceAgent = new PriceAgent({
    signer: signers[1],
    bus,
    logger,
    contracts: makeContracts(signers[1]),
  });

  const paymentAgent = new PaymentAgent(
    {
      signer: signers[2],
      bus,
      logger,
      contracts: makeContracts(signers[2]),
    },
    merchantAddress
  );

  // Phase 1: Register agents on-chain
  console.log("\n--- Phase 1: Agent Registration ---\n");

  const orderAgentId = await orderAgent.register("https://agent.example.com/order-agent.json");
  const priceAgentId = await priceAgent.register("https://agent.example.com/price-agent.json");
  const paymentAgentId = await paymentAgent.register("https://agent.example.com/payment-agent.json");

  console.log(`\nRegistered: OrderAgent=#${orderAgentId}, PriceAgent=#${priceAgentId}, PaymentAgent=#${paymentAgentId}`);

  // Phase 2: Execute commerce flow
  console.log("\n--- Phase 2: Commerce Flow ---\n");

  const result = await orderAgent.placeOrder("laptop");
  console.log("\nOrder result:", JSON.stringify(result, null, 2));

  // Phase 3: Submit mutual feedback
  console.log("\n--- Phase 3: Mutual Feedback ---\n");

  await orderAgent.giveFeedback(priceAgentId, 95, "starred", "responseTime");
  await orderAgent.giveFeedback(paymentAgentId, 90, "starred", "successRate");
  await priceAgent.giveFeedback(orderAgentId, 88, "starred", "successRate");
  await paymentAgent.giveFeedback(orderAgentId, 92, "starred", "successRate");

  // Flush logs
  console.log("\n--- Phase 4: Saving Events ---\n");
  const eventsPath = logger.flush();

  console.log("\n" + "=".repeat(60));
  console.log("  PoC Complete!");
  console.log("=".repeat(60) + "\n");

  return eventsPath;
}
