import { AgentBase, AgentConfig } from "../core/agent-base.js";
import { AgentMessage } from "../core/message-bus.js";

// Vendor catalogs — different stores have different USD prices and ratings
interface VendorQuote {
  vendor: string;
  priceUsd: number;
  rating: number;       // vendor reputation 1-5
  deliveryDays: number;
  inStock: boolean;
}

const VENDOR_CATALOGS: Record<string, VendorQuote[]> = {
  laptop: [
    { vendor: "TechDirect", priceUsd: 1299.99, rating: 4.5, deliveryDays: 2, inStock: true },
    { vendor: "MegaStore", priceUsd: 1249.50, rating: 3.8, deliveryDays: 5, inStock: true },
    { vendor: "PrimeElectro", priceUsd: 1189.00, rating: 4.2, deliveryDays: 3, inStock: true },
    { vendor: "BudgetTech", priceUsd: 1099.99, rating: 2.9, deliveryDays: 7, inStock: false },
  ],
  phone: [
    { vendor: "TechDirect", priceUsd: 899.99, rating: 4.5, deliveryDays: 1, inStock: true },
    { vendor: "MegaStore", priceUsd: 879.00, rating: 3.8, deliveryDays: 4, inStock: true },
    { vendor: "MobileHub", priceUsd: 849.50, rating: 4.0, deliveryDays: 2, inStock: true },
  ],
  tablet: [
    { vendor: "TechDirect", priceUsd: 599.99, rating: 4.5, deliveryDays: 2, inStock: true },
    { vendor: "PrimeElectro", priceUsd: 549.00, rating: 4.2, deliveryDays: 3, inStock: true },
  ],
  headphones: [
    { vendor: "AudioPro", priceUsd: 349.99, rating: 4.8, deliveryDays: 1, inStock: true },
    { vendor: "MegaStore", priceUsd: 329.00, rating: 3.8, deliveryDays: 3, inStock: true },
  ],
  keyboard: [
    { vendor: "TechDirect", priceUsd: 179.99, rating: 4.5, deliveryDays: 2, inStock: true },
    { vendor: "BudgetTech", priceUsd: 149.99, rating: 2.9, deliveryDays: 5, inStock: true },
  ],
};

async function fetchEthPrice(): Promise<{ ethUsd: number; source: string }> {
  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd"
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { ethereum: { usd: number } };
    return { ethUsd: data.ethereum.usd, source: "CoinGecko" };
  } catch {
    // Fallback price if API is unreachable
    console.log("  PriceAgent: CoinGecko unavailable, using fallback ETH price");
    return { ethUsd: 2500, source: "fallback" };
  }
}

function scoredSort(quotes: VendorQuote[]): (VendorQuote & { score: number })[] {
  // Score = weighted combination: lower price is better, higher rating is better, faster delivery is better
  const maxPrice = Math.max(...quotes.map((q) => q.priceUsd));
  const maxDays = Math.max(...quotes.map((q) => q.deliveryDays));

  return quotes
    .filter((q) => q.inStock)
    .map((q) => {
      const priceScore = (1 - q.priceUsd / maxPrice) * 40;     // 40% weight
      const ratingScore = (q.rating / 5) * 35;                  // 35% weight
      const deliveryScore = (1 - q.deliveryDays / maxDays) * 25; // 25% weight
      return { ...q, score: Math.round((priceScore + ratingScore + deliveryScore) * 100) / 100 };
    })
    .sort((a, b) => b.score - a.score);
}

export class PriceAgent extends AgentBase {
  constructor(config: Omit<AgentConfig, "name" | "role">) {
    super({ ...config, name: "PriceAgent", role: "price-oracle" });
  }

  async handleMessage(msg: AgentMessage): Promise<void> {
    if (msg.action === "price-check") {
      const { orderId, item } = msg.payload as { orderId: string; item: string };
      const key = item.toLowerCase();

      console.log(`\n  PriceAgent: Comparing prices for "${item}"...`);

      // 1. Fetch real-time ETH/USD price
      const { ethUsd, source } = await fetchEthPrice();
      console.log(`  PriceAgent: ETH/USD = $${ethUsd.toLocaleString()} (${source})`);

      // 2. Get vendor quotes
      const quotes = VENDOR_CATALOGS[key];
      if (!quotes || quotes.length === 0) {
        console.log(`  PriceAgent: No vendors found for "${item}", using default`);
        this.sendMessage("OrderAgent", "response", "price-result", {
          orderId,
          item,
          price: 0.01,
          currency: "ETH",
          comparison: [],
          ethUsd,
          ethPriceSource: source,
        });
        return;
      }

      // 3. Score and rank vendors
      const ranked = scoredSort(quotes);

      console.log(`  PriceAgent: Found ${ranked.length} in-stock vendors:`);
      ranked.forEach((q, i) => {
        const ethPrice = (q.priceUsd / ethUsd).toFixed(6);
        const marker = i === 0 ? " ★ BEST" : "";
        console.log(
          `    ${i + 1}. ${q.vendor}: $${q.priceUsd} (${ethPrice} ETH) | ` +
          `rating: ${q.rating}/5 | ${q.deliveryDays}d delivery | score: ${q.score}${marker}`
        );
      });

      const best = ranked[0];
      const bestEthPrice = parseFloat((best.priceUsd / ethUsd).toFixed(6));

      // 4. Build comparison data for viz/logging
      const comparison = ranked.map((q) => ({
        vendor: q.vendor,
        priceUsd: q.priceUsd,
        priceEth: parseFloat((q.priceUsd / ethUsd).toFixed(6)),
        rating: q.rating,
        deliveryDays: q.deliveryDays,
        score: q.score,
      }));

      console.log(
        `  PriceAgent: Recommending ${best.vendor} at $${best.priceUsd} (${bestEthPrice} ETH)\n`
      );

      this.sendMessage("OrderAgent", "response", "price-result", {
        orderId,
        item,
        price: bestEthPrice,
        priceUsd: best.priceUsd,
        currency: "ETH",
        vendor: best.vendor,
        rating: best.rating,
        deliveryDays: best.deliveryDays,
        comparison,
        ethUsd,
        ethPriceSource: source,
      });
    }
  }
}
