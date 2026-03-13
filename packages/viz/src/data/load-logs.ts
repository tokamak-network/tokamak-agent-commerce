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

export async function loadEvents(): Promise<LogEvent[]> {
  try {
    const res = await fetch("/events.json");
    if (!res.ok) return getSampleEvents();
    return await res.json();
  } catch {
    return getSampleEvents();
  }
}

function getSampleEvents(): LogEvent[] {
  return [
    { timestamp: 1710000000000, type: "onchain", category: "register", from: "OrderAgent", action: "registered as agent #1", details: { agentId: 1 }, txHash: "0xabc123...def456" },
    { timestamp: 1710000001000, type: "onchain", category: "register", from: "PriceAgent", action: "registered as agent #2", details: { agentId: 2 }, txHash: "0xdef456...abc789" },
    { timestamp: 1710000002000, type: "onchain", category: "register", from: "PaymentAgent", action: "registered as agent #3", details: { agentId: 3 }, txHash: "0x789abc...def012" },
    { timestamp: 1710000003000, type: "offchain", category: "message", from: "OrderAgent", to: "PriceAgent", action: "price-check", details: { item: "laptop" } },
    { timestamp: 1710000004000, type: "offchain", category: "message", from: "PriceAgent", to: "OrderAgent", action: "price-result", details: { price: 0.05, currency: "ETH" } },
    { timestamp: 1710000005000, type: "offchain", category: "message", from: "OrderAgent", to: "PaymentAgent", action: "process-payment", details: { amount: 0.05 } },
    { timestamp: 1710000006000, type: "onchain", category: "payment", from: "PaymentAgent", to: "merchant", action: "paid 0.05 ETH for laptop", details: { amount: 0.05 }, txHash: "0x456def...789abc" },
    { timestamp: 1710000007000, type: "offchain", category: "message", from: "PaymentAgent", to: "OrderAgent", action: "payment-confirmed", details: { amount: 0.05 } },
    { timestamp: 1710000008000, type: "onchain", category: "feedback", from: "OrderAgent", action: "feedback to agent #2: 95/100", details: { targetAgentId: 2, value: 95, tag1: "starred" }, txHash: "0xfeed01...aaa" },
    { timestamp: 1710000009000, type: "onchain", category: "feedback", from: "OrderAgent", action: "feedback to agent #3: 90/100", details: { targetAgentId: 3, value: 90, tag1: "starred" }, txHash: "0xfeed02...bbb" },
    { timestamp: 1710000010000, type: "onchain", category: "feedback", from: "PriceAgent", action: "feedback to agent #1: 88/100", details: { targetAgentId: 1, value: 88, tag1: "starred" }, txHash: "0xfeed03...ccc" },
    { timestamp: 1710000011000, type: "onchain", category: "feedback", from: "PaymentAgent", action: "feedback to agent #1: 92/100", details: { targetAgentId: 1, value: 92, tag1: "starred" }, txHash: "0xfeed04...ddd" },
  ];
}
