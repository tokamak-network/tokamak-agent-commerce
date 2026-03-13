# 스마트 컨트랙트 & SDK 가이드

## 공식 컨트랙트

**레포지토리:** https://github.com/erc-8004/erc-8004-contracts
**라이선스:** CC0 (Public Domain)
**언어:** Solidity 0.8.24 + TypeScript (Hardhat 3.0.6)

### 컨트랙트 구조

3개의 **업그레이더블 레지스트리** (UUPS 프록시 패턴):

#### 1. IdentityRegistryUpgradeable.sol
- **상속:** `ERC721URIStorageUpgradeable`, `OwnableUpgradeable`, `UUPSUpgradeable`, `EIP712Upgradeable`
- Token name: `"AgentIdentity"`, symbol: `"AGENT"`
- EIP-712 domain: `name="ERC8004IdentityRegistry", version="1"`
- `register()` — 3가지 오버로드 (인자 없음 / URI만 / URI + metadata 배열)
- `agentWallet` — 예약된 메타데이터 키, EIP-712 서명으로 관리 (ECDSA → ERC-1271 폴백)
- `MAX_DEADLINE_DELAY`: 5분
- NFT 전송 시 `agentWallet` 자동 초기화 (`_update` 오버라이드)
- ERC-7201 네임스페이스 스토리지: `erc8004.identity.registry`

#### 2. ReputationRegistryUpgradeable.sol
- **상속:** `OwnableUpgradeable`, `UUPSUpgradeable`
- 피드백 값: `int128 value` + `uint8 valueDecimals` (부호있는 고정소수점, 최대 18 decimals)
- **셀프 피드백 방지:** `isAuthorizedOrOwner(msg.sender, agentId)` 체크
- 피드백 인덱스: (agentId, clientAddress) 쌍 당 1-indexed
- `getSummary`: 반드시 비어있지 않은 `clientAddresses` 배열 필요 (안티-Sybil)
- 평균 계산: WAD (18-decimal) 정규화 후 mode decimal precision으로 반환
- ERC-7201 네임스페이스: `erc8004.reputation.registry.2`

#### 3. ValidationRegistryUpgradeable.sol
- **상속:** `OwnableUpgradeable`, `UUPSUpgradeable`
- `response`: `uint8` (0-100 점수)
- 에이전트 owner/operator만 `validationRequest` 생성 가능
- 지정된 validator만 `validationResponse` 제출 가능
- ERC-7201 네임스페이스: `erc8004.validation.registry`

#### 헬퍼 컨트랙트
- **ERC1967Proxy.sol** — OpenZeppelin ERC1967Proxy 래퍼
- **MinimalUUPS.sol** — 테스트넷 vanity 프록시 플레이스홀더 (owner: `0x547289319C3e6aedB179C0b8e8aF0B5ACd062603`)
- **MinimalUUPSMainnet.sol** — 메인넷용 (version "1.0.0")
- **SingletonFactory.sol** — CREATE2 기반 배포

### 배포 패턴

- **CREATE2 + Safe Singleton Factory** (`0x914d7Fec6aaC8cd542e72Bca78B30650d45643d7`)
- **Vanity address** — 모든 프록시 주소가 `0x8004`로 시작
- **2단계 배포:** MinimalUUPS 프록시 → 구현체 배포 → `upgradeToAndCall`로 업그레이드
- 현재 버전: `"2.0.0"` (`reinitializer(2)`)

### 배포된 주소

**메인넷** (Ethereum, Base, Arbitrum, Optimism, Polygon, Avalanche, BSC, Monad, Scroll, Gnosis, Celo, Taiko, Linea, MegaETH, XLayer, Abstract, Mantle, Soneium, GOAT, Metis, Hedera, SKALE, Shape — 23+ 체인):

| 컨트랙트 | 주소 |
|---|---|
| IdentityRegistry | `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` |
| ReputationRegistry | `0x8004BAa17C55a88189AE136b182e5fdA19dE9b63` |
| ValidationRegistry | `0x8004Cc8439f36fd5F9F049D9fF86523Df6dAAB58` |

**테스트넷** (Sepolia, Base Sepolia, Arbitrum Sepolia, OP Sepolia, Polygon Amoy 등 25+ 체인):

| 컨트랙트 | 주소 |
|---|---|
| IdentityRegistry | `0x8004A818BFB912233c491871b3d84c89A494BD9e` |
| ReputationRegistry | `0x8004B663056A597Dffe9eCcC1965A193B7388713` |
| ValidationRegistry | `0x8004Cb1BF31DAf7788923b405b754f57acEB4272` |

### 주요 의존성

- `@openzeppelin/contracts`: `^5.4.0`
- `@openzeppelin/contracts-upgradeable`: `^5.4.0`
- `hardhat`: `^3.0.6`
- `viem`: `^2.45.1`
- `ethers`: `^6.15.0`

### 빌드 & 테스트

```bash
git clone https://github.com/erc-8004/erc-8004-contracts.git
cd erc-8004-contracts
npm install
# 테스트 (Node.js native test runner)
node --import tsx --test test/core.ts
```

---

## SDK 선택지

### 1. erc-8004-js (추천 — thin wrapper)

**npm:** `npm install erc-8004-js`
**GitHub:** https://github.com/tetratorus/erc-8004-js
**어댑터:** ethers.js, viem 모두 지원

```typescript
import { ERC8004Client, EthersAdapter } from 'erc-8004-js';

const client = new ERC8004Client({
  adapter,
  addresses: {
    identityRegistry: '0x8004A818BFB912233c491871b3d84c89A494BD9e',
    reputationRegistry: '0x8004B663056A597Dffe9eCcC1965A193B7388713',
    validationRegistry: '0x8004Cb1BF31DAf7788923b405b754f57acEB4272',
    chainId: 11155111, // Sepolia
  },
});

// Identity
client.identity.registerWithURI(uri);
client.identity.getOwner(agentId);
client.identity.getTokenURI(agentId);

// Reputation
client.reputation.giveFeedback({ agentId, score, tags, comment });
client.reputation.getSummary(agentId);

// Validation
client.validation.validationRequest({ ... });
client.validation.getValidationStatus(requestHash);
```

### 2. agent0-sdk (higher-level, alpha)

**npm:** `npm install agent0-sdk`
**GitHub:** https://github.com/agent0lab/agent0-ts

- IPFS 기반 에이전트 등록 (Pinata/Filecoin/Helia)
- Agent Discovery (`searchAgents`)
- MCP/A2A 설정 (`agent.setMCP()`, `agent.setA2A()`)
- 멀티체인: Ethereum, Sepolia, Polygon
- 아직 알파 버전

### 3. @agentic-trust/8004-ext-sdk

**npm:** `npm install @agentic-trust/8004-ext-sdk`
- ENS 통합
- 멀티체인 (Ethereum L1/L2, Base, Optimism)
- 조직 지원

### 4. 0xgasless/agent-sdk

**GitHub:** https://github.com/0xgasless/agent-sdk
- ERC-8004 + x402 결제 프로토콜
- 가스리스 자동 결제

---

## 에코시스템 프로젝트

### 레퍼런스 구현
| 프로젝트 | 설명 | URL |
|---|---|---|
| Ch40s Chain | 레퍼런스 구현 + SDK | https://github.com/ChaosChain/trustless-agents-erc-ri |
| ChaosChain SDK | JS SDK | https://github.com/ChaosChain/chaoschain/tree/main/packages/sdk |
| Vistara / Agent Arena | SDK + 예제 | https://github.com/vistara-apps/agent-arena-v1 |

### 에이전트 프레임워크
| 프로젝트 | 설명 | URL |
|---|---|---|
| Ensemble | 에이전트 협업 프레임워크 | https://docs.ensemble.codes |
| ISEK | 분산 에이전트 네트워크 | https://github.com/isekOS/ISEK |
| AgentStore | 오픈소스 마켓플레이스 | https://github.com/techgangboss/agentstore |

### TEE / 보안
| 프로젝트 | 설명 | URL |
|---|---|---|
| Automata DCAP | SGX/TDX 증명 | https://github.com/automata-network/automata-dcap-attestation |
| Phala dstack | TEE 에이전트 배포 | https://github.com/Dstack-TEE/dstack |
| Phala ERC-8004 | TEE 에이전트 예제 | https://github.com/Phala-Network/erc-8004-tee-agent |

### 아이덴티티
| 프로젝트 | 설명 | URL |
|---|---|---|
| Chitin | Soul identity (Base L2) + W3C DID | https://chitin.id |
| Chitin MCP Server | MCP 서버 | https://www.npmjs.com/package/chitin-mcp-server |

### 기타 SDK
| SDK | 언어 | URL |
|---|---|---|
| erc-8004-py | Python | https://github.com/tetratorus/erc-8004-py |
| Praxis Python SDK | Python | https://github.com/prxs-ai/praxis-py-sdk |
| Praxis Go SDK | Go | https://github.com/prxs-ai/praxis-go-sdk |
| 8004-solana-ts | TypeScript (Solana) | https://github.com/QuantuLabs/8004-solana-ts |

### 큐레이션 리소스
- **Awesome ERC-8004 (공식):** https://github.com/erc-8004/awesome-8004
- **Awesome ERC-8004 (커뮤니티):** https://github.com/sudeepb02/awesome-erc8004
- **커뮤니티 Telegram:** http://t.me/ERC8004
