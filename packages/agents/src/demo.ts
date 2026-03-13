/**
 * ERC-8004 Multi-Agent Commerce — Educational Demo
 *
 * 각 단계를 설명과 함께 실행하여 시스템 동작을 이해할 수 있도록 합니다.
 *
 * 핵심 개념:
 * 1. ERC-8004 Identity Registry  — 에이전트를 NFT로 등록 (온체인)
 * 2. 에이전트 간 메시지 통신       — EventEmitter 기반 (오프체인)
 * 3. 온체인 결제                  — ETH 전송 (온체인)
 * 4. ERC-8004 Reputation Registry — 상호 평가 (온체인)
 */

import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import { MessageBus } from "./core/message-bus.js";
import { Logger } from "./core/logger.js";
import { IDENTITY_ABI, REPUTATION_ABI } from "./core/agent-base.js";
import { OrderAgent } from "./agents/order-agent.js";
import { PriceAgent } from "./agents/price-agent.js";
import { PaymentAgent } from "./agents/payment-agent.js";

// ── 유틸리티 ─────────────────────────────────────────────

const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";
const DIM = "\x1b[2m";
const CYAN = "\x1b[36m";
const GREEN = "\x1b[32m";
const YELLOW = "\x1b[33m";
const BLUE = "\x1b[34m";
const MAGENTA = "\x1b[35m";
const RED = "\x1b[31m";
const BG_BLUE = "\x1b[44m";
const BG_GREEN = "\x1b[42m";
const BG_YELLOW = "\x1b[43m";
const BG_MAGENTA = "\x1b[45m";
const WHITE = "\x1b[37m";

function banner(text: string) {
  const line = "═".repeat(60);
  console.log(`\n${CYAN}${line}${RESET}`);
  console.log(`${CYAN}  ${text}${RESET}`);
  console.log(`${CYAN}${line}${RESET}\n`);
}

function phase(num: number, title: string) {
  console.log(`\n${BG_BLUE}${WHITE}${BOLD} PHASE ${num} ${RESET} ${BOLD}${title}${RESET}\n`);
}

function explain(text: string) {
  console.log(`${DIM}  💡 ${text}${RESET}`);
}

function onchain(text: string) {
  console.log(`  ${BG_GREEN}${WHITE} ON-CHAIN ${RESET} ${GREEN}${text}${RESET}`);
}

function offchain(text: string) {
  console.log(`  ${BG_YELLOW}${WHITE} OFF-CHAIN ${RESET} ${YELLOW}${text}${RESET}`);
}

function arrow(from: string, to: string, msg: string) {
  console.log(`  ${BLUE}${from}${RESET} ${DIM}──→${RESET} ${MAGENTA}${to}${RESET}  ${DIM}│${RESET} ${msg}`);
}

function result(text: string) {
  console.log(`  ${GREEN}✓${RESET} ${text}`);
}

function separator() {
  console.log(`${DIM}  ${"─".repeat(56)}${RESET}`);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ── 메인 ─────────────────────────────────────────────────

async function demo() {
  banner("ERC-8004 Multi-Agent Commerce — Educational Demo");

  console.log(`${BOLD}  이 데모는 다음을 보여줍니다:${RESET}`);
  console.log(`  1. AI 에이전트를 블록체인에 NFT로 등록하는 과정`);
  console.log(`  2. 에이전트 간 메시지를 주고받으며 커머스 작업을 수행하는 과정`);
  console.log(`  3. 실제 ETH를 전송하는 온체인 결제`);
  console.log(`  4. 에이전트 간 상호 평가 (Reputation) 시스템`);
  console.log();
  console.log(`${DIM}  ┌─ 온체인 (블록체인) ─────────────────────────────┐`);
  console.log(`  │  Identity Registry : 에이전트 등록 (ERC-721 NFT) │`);
  console.log(`  │  Reputation Registry : 피드백/평점 저장           │`);
  console.log(`  │  ETH Transfer : 결제 처리                        │`);
  console.log(`  └─────────────────────────────────────────────────┘`);
  console.log(`  ┌─ 오프체인 (메모리 내) ──────────────────────────┐`);
  console.log(`  │  MessageBus : 에이전트 간 요청/응답 메시지       │`);
  console.log(`  │  가격 비교, 주문 조율 등 비즈니스 로직           │`);
  console.log(`  └─────────────────────────────────────────────────┘${RESET}`);

  await sleep(1500);

  // ── 설정 ───────────────────────────────────────────────

  const addressesPath = path.resolve(
    import.meta.dirname,
    "..",
    "..",
    "contracts",
    "deployed-addresses.json"
  );

  if (!fs.existsSync(addressesPath)) {
    console.error(`${RED}deployed-addresses.json not found. Run deploy first.${RESET}`);
    process.exit(1);
  }

  const addresses = JSON.parse(fs.readFileSync(addressesPath, "utf-8"));
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const signers = await Promise.all([
    provider.getSigner(5),
    provider.getSigner(6),
    provider.getSigner(7),
  ]);
  const merchantAddress = await (await provider.getSigner(8)).getAddress();

  const bus = new MessageBus();
  const logger = new Logger();

  // 메시지 버스 모니터링 — 모든 메시지를 시각적으로 표시
  bus.onAll((msg) => {
    arrow(msg.from, msg.to, `${msg.action} ${DIM}(${msg.type})${RESET}`);
  });

  function makeContracts(signer: ethers.JsonRpcSigner) {
    return {
      identityRegistry: new ethers.Contract(addresses.identityRegistry, IDENTITY_ABI, signer),
      reputationRegistry: new ethers.Contract(addresses.reputationRegistry, REPUTATION_ABI, signer),
    };
  }

  const orderAgent = new OrderAgent({ signer: signers[0], bus, logger, contracts: makeContracts(signers[0]) });
  const priceAgent = new PriceAgent({ signer: signers[1], bus, logger, contracts: makeContracts(signers[1]) });
  const paymentAgent = new PaymentAgent({ signer: signers[2], bus, logger, contracts: makeContracts(signers[2]) }, merchantAddress);

  // ══════════════════════════════════════════════════════
  // PHASE 1: 에이전트 등록
  // ══════════════════════════════════════════════════════

  phase(1, "에이전트를 블록체인에 등록");

  explain("ERC-8004 Identity Registry는 각 에이전트를 ERC-721 NFT로 민팅합니다.");
  explain("이 NFT가 에이전트의 '신분증' 역할을 합니다.");
  explain("agentURI는 에이전트의 능력/엔드포인트를 설명하는 JSON 파일을 가리킵니다.");
  console.log();

  const agentAddrs = await Promise.all(signers.map((s) => s.getAddress()));

  // OrderAgent 등록
  separator();
  console.log(`  ${BOLD}OrderAgent 등록${RESET} (지갑: ${DIM}${agentAddrs[0].slice(0, 10)}...${RESET})`);
  explain('register("https://agent.example.com/order-agent.json") 호출');
  explain("→ ERC-721 NFT가 민팅되고, agentId가 반환됩니다.");
  const orderAgentId = await orderAgent.register("https://agent.example.com/order-agent.json");
  onchain(`OrderAgent → agentId #${orderAgentId} (NFT 민팅 완료)`);
  await sleep(800);

  // PriceAgent 등록
  separator();
  console.log(`  ${BOLD}PriceAgent 등록${RESET} (지갑: ${DIM}${agentAddrs[1].slice(0, 10)}...${RESET})`);
  const priceAgentId = await priceAgent.register("https://agent.example.com/price-agent.json");
  onchain(`PriceAgent → agentId #${priceAgentId} (NFT 민팅 완료)`);
  await sleep(800);

  // PaymentAgent 등록
  separator();
  console.log(`  ${BOLD}PaymentAgent 등록${RESET} (지갑: ${DIM}${agentAddrs[2].slice(0, 10)}...${RESET})`);
  const paymentAgentId = await paymentAgent.register("https://agent.example.com/payment-agent.json");
  onchain(`PaymentAgent → agentId #${paymentAgentId} (NFT 민팅 완료)`);
  await sleep(800);

  separator();
  result(`3개 에이전트가 Identity Registry에 등록됨 (온체인 tx 3개)`);
  console.log();
  console.log(`${DIM}  Identity Registry 상태:${RESET}`);
  console.log(`${DIM}  ┌────────────────┬──────────┬────────────────────┐${RESET}`);
  console.log(`${DIM}  │ Agent          │ agentId  │ Role               │${RESET}`);
  console.log(`${DIM}  ├────────────────┼──────────┼────────────────────┤${RESET}`);
  console.log(`${DIM}  │ OrderAgent     │ #${orderAgentId}       │ Orchestrator       │${RESET}`);
  console.log(`${DIM}  │ PriceAgent     │ #${priceAgentId}       │ Price Oracle       │${RESET}`);
  console.log(`${DIM}  │ PaymentAgent   │ #${paymentAgentId}       │ Payment Processor  │${RESET}`);
  console.log(`${DIM}  └────────────────┴──────────┴────────────────────┘${RESET}`);

  await sleep(1500);

  // ══════════════════════════════════════════════════════
  // PHASE 2: 커머스 플로우
  // ══════════════════════════════════════════════════════

  phase(2, "커머스 워크플로우 실행");

  explain("사용자가 'laptop' 주문 → OrderAgent가 다른 에이전트들과 협업하여 처리합니다.");
  console.log();
  console.log(`${DIM}  실행 흐름:${RESET}`);
  console.log(`${DIM}  ┌──────────┐    price-check     ┌──────────┐${RESET}`);
  console.log(`${DIM}  │  Order   │ ──────────────────→ │  Price   │${RESET}`);
  console.log(`${DIM}  │  Agent   │ ←────────────────── │  Agent   │${RESET}`);
  console.log(`${DIM}  │          │    price-result     └──────────┘${RESET}`);
  console.log(`${DIM}  │          │                                ${RESET}`);
  console.log(`${DIM}  │          │    process-payment  ┌──────────┐${RESET}`);
  console.log(`${DIM}  │          │ ──────────────────→ │ Payment  │${RESET}`);
  console.log(`${DIM}  │          │ ←────────────────── │  Agent   │${RESET}`);
  console.log(`${DIM}  └──────────┘  payment-confirmed  └──────────┘${RESET}`);
  console.log();

  await sleep(1500);

  // Step 2a: 주문 시작
  separator();
  console.log(`  ${BOLD}Step 2a: 주문 접수${RESET}`);
  explain('사용자 → OrderAgent: "laptop 주문해줘"');
  explain("OrderAgent가 PriceAgent에게 가격 조회를 요청합니다. (오프체인 메시지)");
  console.log();

  // Step 2b-2d: 전체 플로우 실행
  console.log(`  ${BOLD}Step 2b: 가격 비교 → 결제 → 완료${RESET}`);
  explain("PriceAgent: CoinGecko API로 실시간 ETH/USD 가격을 가져옵니다.");
  explain("PriceAgent: 여러 벤더의 가격을 비교하고 최적 옵션을 추천합니다.");
  explain("PaymentAgent: 추천된 가격으로 실제 ETH를 merchant에게 전송합니다. (온체인)");
  console.log();

  const orderResult = await orderAgent.placeOrder("laptop") as {
    orderId: string;
    item: string;
    status: string;
    txHash: string;
    amount: number;
    currency: string;
  };

  await sleep(500);
  separator();

  result("커머스 플로우 완료!");
  console.log();
  console.log(`  ${DIM}주문 결과:${RESET}`);
  console.log(`    주문 ID: ${orderResult.orderId}`);
  console.log(`    상품: ${orderResult.item}`);
  console.log(`    상태: ${GREEN}${orderResult.status}${RESET}`);
  console.log(`    결제액: ${orderResult.amount} ${orderResult.currency}`);
  console.log(`    tx: ${DIM}${orderResult.txHash.slice(0, 20)}...${RESET}`);

  console.log();
  explain("이 과정에서 오프체인 메시지 4개 + 온체인 tx 1개가 발생했습니다.");
  explain("오프체인: price-check, price-result, process-payment, payment-confirmed");
  explain("온체인: ETH 전송 (PaymentAgent → Merchant)");

  await sleep(1500);

  // ══════════════════════════════════════════════════════
  // PHASE 3: 상호 피드백
  // ══════════════════════════════════════════════════════

  phase(3, "에이전트 간 상호 평가 (Reputation)");

  explain("ERC-8004 Reputation Registry를 통해 에이전트들이 서로를 평가합니다.");
  explain("이 평가는 온체인에 영구적으로 기록됩니다.");
  explain("미래의 에이전트들은 이 평판을 보고 '신뢰할 수 있는 파트너'를 선택합니다.");
  explain("셀프 피드백은 컨트랙트 레벨에서 차단됩니다. (Sybil 방지)");
  console.log();

  separator();
  console.log(`  ${BOLD}OrderAgent → PriceAgent: 95/100${RESET} (starred, responseTime)`);
  explain("빠르고 정확한 가격 비교에 높은 점수");
  await orderAgent.giveFeedback(priceAgentId, 95, "starred", "responseTime");
  onchain("피드백 기록 완료 (tx 전송됨)");
  await sleep(600);

  separator();
  console.log(`  ${BOLD}OrderAgent → PaymentAgent: 90/100${RESET} (starred, successRate)`);
  explain("결제 처리 성공에 대한 평가");
  await orderAgent.giveFeedback(paymentAgentId, 90, "starred", "successRate");
  onchain("피드백 기록 완료");
  await sleep(600);

  separator();
  console.log(`  ${BOLD}PriceAgent → OrderAgent: 88/100${RESET} (starred, successRate)`);
  explain("오케스트레이션 품질에 대한 평가");
  await priceAgent.giveFeedback(orderAgentId, 88, "starred", "successRate");
  onchain("피드백 기록 완료");
  await sleep(600);

  separator();
  console.log(`  ${BOLD}PaymentAgent → OrderAgent: 92/100${RESET} (starred, successRate)`);
  explain("명확한 결제 요청에 대한 평가");
  await paymentAgent.giveFeedback(orderAgentId, 92, "starred", "successRate");
  onchain("피드백 기록 완료");
  await sleep(600);

  separator();
  result("4개의 피드백이 Reputation Registry에 기록됨 (온체인 tx 4개)");

  console.log();
  console.log(`${DIM}  최종 평판:${RESET}`);
  console.log(`${DIM}  ┌────────────────┬────────┬──────────────────────────┐${RESET}`);
  console.log(`${DIM}  │ Agent          │ 평균   │ 받은 평가                │${RESET}`);
  console.log(`${DIM}  ├────────────────┼────────┼──────────────────────────┤${RESET}`);
  console.log(`${DIM}  │ OrderAgent     │  90.0  │ Price(88) + Payment(92)  │${RESET}`);
  console.log(`${DIM}  │ PriceAgent     │  95.0  │ Order(95)                │${RESET}`);
  console.log(`${DIM}  │ PaymentAgent   │  90.0  │ Order(90)                │${RESET}`);
  console.log(`${DIM}  └────────────────┴────────┴──────────────────────────┘${RESET}`);

  await sleep(1000);

  // ══════════════════════════════════════════════════════
  // PHASE 4: 요약
  // ══════════════════════════════════════════════════════

  phase(4, "실행 요약");

  const eventsPath = logger.flush();

  console.log(`  ${BOLD}온체인 트랜잭션 (총 8개):${RESET}`);
  console.log(`    ${GREEN}▪${RESET} 에이전트 등록 × 3  (Identity Registry)`);
  console.log(`    ${GREEN}▪${RESET} ETH 결제 × 1       (직접 전송)`);
  console.log(`    ${GREEN}▪${RESET} 피드백 제출 × 4    (Reputation Registry)`);
  console.log();
  console.log(`  ${BOLD}오프체인 메시지 (총 4개):${RESET}`);
  console.log(`    ${YELLOW}▪${RESET} price-check        (OrderAgent → PriceAgent)`);
  console.log(`    ${YELLOW}▪${RESET} price-result       (PriceAgent → OrderAgent)`);
  console.log(`    ${YELLOW}▪${RESET} process-payment    (OrderAgent → PaymentAgent)`);
  console.log(`    ${YELLOW}▪${RESET} payment-confirmed  (PaymentAgent → OrderAgent)`);
  console.log();
  console.log(`  ${BOLD}ERC-8004의 핵심 가치:${RESET}`);
  console.log(`    1. ${CYAN}Discovery${RESET}   — Identity Registry에서 에이전트를 발견`);
  console.log(`    2. ${CYAN}Trust${RESET}       — Reputation Registry에서 평판을 확인`);
  console.log(`    3. ${CYAN}Engagement${RESET}  — 메시지 버스를 통해 작업을 위임`);
  console.log(`    4. ${CYAN}Payment${RESET}     — 온체인 ETH 전송으로 결제`);
  console.log(`    5. ${CYAN}Feedback${RESET}    — 작업 후 상호 평가로 신뢰 구축`);

  banner("Demo Complete!");

  console.log(`  이벤트 로그: ${DIM}${eventsPath}${RESET}`);
  console.log(`  시각화: ${DIM}npm run start:viz → http://localhost:3000${RESET}`);
  console.log();
}

demo()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(`${RED}Demo failed:${RESET}`, err);
    process.exit(1);
  });
