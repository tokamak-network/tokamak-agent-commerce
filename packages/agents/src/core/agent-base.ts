import { ethers } from "ethers";
import { MessageBus, AgentMessage } from "./message-bus.js";
import { Logger } from "./logger.js";

// Minimal ABIs for the PoC
export const IDENTITY_ABI = [
  "function register(string agentURI) external returns (uint256)",
  "function tokenURI(uint256 tokenId) external view returns (string)",
  "function ownerOf(uint256 tokenId) external view returns (address)",
  "event Registered(uint256 indexed agentId, address indexed owner, string agentURI)",
];

export const REPUTATION_ABI = [
  "function giveFeedback(uint256 agentId, int128 value, string tag1, string tag2) external",
  "function getSummary(uint256 agentId) external view returns (uint64 count, int256 totalValue)",
  "event NewFeedback(uint256 indexed agentId, address indexed client, int128 value, string tag1, string tag2)",
];

export interface AgentConfig {
  name: string;
  role: string;
  signer: ethers.Signer;
  bus: MessageBus;
  logger: Logger;
  contracts: {
    identityRegistry: ethers.Contract;
    reputationRegistry: ethers.Contract;
  };
}

export abstract class AgentBase {
  readonly name: string;
  readonly role: string;
  readonly signer: ethers.Signer;
  protected bus: MessageBus;
  protected logger: Logger;
  protected contracts: AgentConfig["contracts"];
  agentId?: number;

  constructor(config: AgentConfig) {
    this.name = config.name;
    this.role = config.role;
    this.signer = config.signer;
    this.bus = config.bus;
    this.logger = config.logger;
    this.contracts = config.contracts;

    // Subscribe to messages for this agent
    this.bus.subscribe(this.name, (msg) => this.handleMessage(msg));
  }

  async register(uri: string): Promise<number> {
    const tx = await this.contracts.identityRegistry.register(uri);
    const receipt = await tx.wait();

    // Parse the Registered event to get agentId
    const iface = this.contracts.identityRegistry.interface;
    for (const log of receipt.logs) {
      try {
        const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
        if (parsed && parsed.name === "Registered") {
          this.agentId = Number(parsed.args.agentId);
          break;
        }
      } catch {
        // skip non-matching logs
      }
    }

    this.logger.log({
      type: "onchain",
      category: "register",
      from: this.name,
      action: `registered as agent #${this.agentId}`,
      details: { agentId: this.agentId, uri, address: await this.signer.getAddress() },
      txHash: receipt.hash,
    });

    return this.agentId!;
  }

  async giveFeedback(targetAgentId: number, value: number, tag1: string, tag2: string): Promise<string> {
    const tx = await this.contracts.reputationRegistry.giveFeedback(
      targetAgentId,
      value,
      tag1,
      tag2
    );
    const receipt = await tx.wait();

    this.logger.log({
      type: "onchain",
      category: "feedback",
      from: this.name,
      action: `feedback to agent #${targetAgentId}: ${value}/100`,
      details: { targetAgentId, value, tag1, tag2 },
      txHash: receipt.hash,
    });

    return receipt.hash;
  }

  protected sendMessage(
    to: string,
    type: AgentMessage["type"],
    action: string,
    payload: Record<string, unknown>
  ): AgentMessage {
    const msg = this.bus.send({ from: this.name, to, type, action, payload });
    this.logger.log({
      type: "offchain",
      category: "message",
      from: this.name,
      to,
      action,
      details: payload,
    });
    return msg;
  }

  abstract handleMessage(msg: AgentMessage): Promise<void>;
}
