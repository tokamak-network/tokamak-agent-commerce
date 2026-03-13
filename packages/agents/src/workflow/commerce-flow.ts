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

  // Connect to local Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");

  // Use Hardhat's default accounts
  const accounts = [
    new ethers.Wallet("0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80", provider), // Account #0
    new ethers.Wallet("0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d", provider), // Account #1
    new ethers.Wallet("0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a", provider),  // Account #2
  ];

  // A fourth account as the merchant
  const merchantAddress = "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"; // Account #4

  // Setup shared infrastructure
  const bus = new MessageBus();
  const logger = new Logger();

  // Create contract instances for each agent
  function makeContracts(wallet: ethers.Wallet) {
    return {
      identityRegistry: new ethers.Contract(addresses.identityRegistry, IDENTITY_ABI, wallet),
      reputationRegistry: new ethers.Contract(addresses.reputationRegistry, REPUTATION_ABI, wallet),
    };
  }

  // Create agents
  const orderAgent = new OrderAgent({
    wallet: accounts[0],
    bus,
    logger,
    contracts: makeContracts(accounts[0]),
  });

  const priceAgent = new PriceAgent({
    wallet: accounts[1],
    bus,
    logger,
    contracts: makeContracts(accounts[1]),
  });

  const paymentAgent = new PaymentAgent(
    {
      wallet: accounts[2],
      bus,
      logger,
      contracts: makeContracts(accounts[2]),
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

  // OrderAgent rates PriceAgent and PaymentAgent
  await orderAgent.giveFeedback(priceAgentId, 95, "starred", "responseTime");
  await orderAgent.giveFeedback(paymentAgentId, 90, "starred", "successRate");

  // PriceAgent rates OrderAgent
  await priceAgent.giveFeedback(orderAgentId, 88, "starred", "successRate");

  // PaymentAgent rates OrderAgent
  await paymentAgent.giveFeedback(orderAgentId, 92, "starred", "successRate");

  // Flush logs
  console.log("\n--- Phase 4: Saving Events ---\n");
  const eventsPath = logger.flush();

  console.log("\n" + "=".repeat(60));
  console.log("  PoC Complete!");
  console.log("=".repeat(60) + "\n");

  return eventsPath;
}
