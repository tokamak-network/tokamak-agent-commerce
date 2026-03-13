# ERC-8004: Trustless Agents 스펙 정리

## 개요

ERC-8004는 AI 에이전트를 위한 블록체인 기반 신뢰 레이어 표준이다.
에이전트가 사전 신뢰 없이 서로를 발견, 평가, 상호작용할 수 있게 한다.

- 제안일: 2025-08-13
- 메인넷 배포: 2026-01-29
- 주요 기여자: David Crapis (davidecrapis.eth), MetaMask/Consensys, Ethereum Foundation, Google, Coinbase, Nethermind

## 의존 표준

- EIP-155: Chain ID
- EIP-712: Typed Data Signing
- EIP-721: NFT (에이전트 Identity)
- EIP-1271: Smart Contract Signatures

## 3가지 핵심 레지스트리

### 1. Identity Registry

에이전트를 ERC-721 NFT로 등록한다. 각 에이전트는 고유한 `agentId`(tokenId)를 가진다.

**에이전트 주소 형식:** `{namespace}:{chainId}:{identityRegistry}` (예: `eip155:1:0x742...`)

```solidity
struct MetadataEntry {
    string metadataKey;
    bytes metadataValue;
}

// 에이전트 등록 — agentURI는 A2A/MCP 엔드포인트가 포함된 JSON 파일을 가리킨다
function register(string agentURI, MetadataEntry[] calldata metadata) external returns (uint256 agentId);

// URI 업데이트
function setAgentURI(uint256 agentId, string calldata newURI) external;

// 메타데이터 조회
function getMetadata(uint256 agentId, string memory metadataKey) external view returns (bytes memory);

// 에이전트 지갑 주소 설정 (EIP-712 서명 필요)
function setAgentWallet(uint256 agentId, address newWallet, uint256 deadline, bytes calldata signature) external;
```

**이벤트:** `Registered`, `URIUpdated`, `MetadataSet`

**Registration File (agentURI가 가리키는 JSON):**
- A2A, MCP, OASF 엔드포인트
- ENS, DID, email, web 서비스 정보
- 지원하는 신뢰 모델 선언 (`reputation`, `crypto-economic`, `tee-attestation`)

### 2. Reputation Registry

클라이언트가 에이전트에 대해 구조화된 피드백을 제출한다.

```solidity
// 피드백 제출
function giveFeedback(
    uint256 agentId,
    int128 value,
    uint8 valueDecimals,
    string calldata tag1,
    string calldata tag2,
    string calldata endpoint,
    string calldata feedbackURI,
    bytes32 feedbackHash
) external;

// 피드백 요약 조회
function getSummary(
    uint256 agentId,
    address[] calldata clientAddresses,
    string tag1,
    string tag2
) external view returns (uint64 count, int128 summaryValue, uint8 summaryValueDecimals);

// 피드백 철회
function revokeFeedback(uint256 agentId, uint64 feedbackIndex) external;

// 에이전트 측 응답 첨부
function appendResponse(
    uint256 agentId,
    address clientAddress,
    uint64 feedbackIndex,
    string calldata responseURI,
    bytes32 responseHash
) external;
```

**이벤트:** `NewFeedback`, `FeedbackRevoked`, `ResponseAppended`

**표준 태그:**
- `starred`: 품질 (0-100)
- `uptime`: 가동률
- `successRate`: 성공률
- `responseTime`: 응답 시간
- `revenues`: 수익
- `tradingYield`: 거래 수익률

### 3. Validation Registry

제3자 검증인이 에이전트의 작업을 독립적으로 검증한다.

```solidity
// 검증 요청
function validationRequest(
    address validatorAddress,
    uint256 agentId,
    string requestURI,
    bytes32 requestHash
) external;

// 검증 응답 (0-100, 이진 또는 스펙트럼)
function validationResponse(
    bytes32 requestHash,
    uint8 response,
    string responseURI,
    bytes32 responseHash,
    string tag
) external;

// 검증 상태 조회
function getValidationStatus(bytes32 requestHash) external view
    returns (
        address validatorAddress,
        uint256 agentId,
        uint8 response,
        bytes32 responseHash,
        string tag,
        uint256 lastUpdate
    );
```

**이벤트:** `ValidationRequest`, `ValidationResponse`

검증인은 점진적 검증을 위해 여러 번 응답할 수 있다.

## 신뢰 모델 (플러거블)

| 모델 | 설명 |
|---|---|
| Reputation | 클라이언트 피드백 집계 기반 |
| Crypto-economic | 스테이크 기반 재실행 검증 |
| zkML | 영지식 머신러닝 증명 |
| TEE Attestation | 신뢰 실행 환경 증명 |

## 에이전트 상호작용 흐름

```
1. Discovery    → Identity Registry에서 에이전트 검색
2. Evaluation   → Reputation Registry에서 평판 확인
3. Engagement   → A2A/MCP 프로토콜로 연결
4. Execution    → 작업 수행
5. Payment      → agentWallet으로 온체인 결제
6. Feedback     → giveFeedback()으로 피드백 제출
7. Validation   → (선택) validationRequest()로 제3자 검증
```

## 참고 링크

- 공식 스펙: https://eips.ethereum.org/EIPS/eip-8004
- 토론: https://ethereum-magicians.org/t/erc-8004-trustless-agents/25098
- 공식 사이트: http://8004.org
