# 에이전트 아키텍처 설계

## 개요

tokamak-agent-commerce 프로젝트에서 복수의 에이전트가 커머스 시나리오를 수행한다.
각 에이전트는 ERC-8004 Identity Registry에 등록되고, 서로를 발견하여 A2A 프로토콜로 통신한다.

## 에이전트 구성 (예시)

### 1. Order Agent (주문 에이전트)
- **역할:** 사용자 주문 접수 및 워크플로우 오케스트레이션
- **동작:** 다른 에이전트들에게 하위 작업을 위임
- **트리거:** 사용자 요청

### 2. Price Agent (가격 비교 에이전트)
- **역할:** 상품 가격 비교 및 최적 옵션 추천
- **동작:** 외부 데이터 소스 조회 → 결과 반환
- **트리거:** Order Agent로부터 요청

### 3. Payment Agent (결제 에이전트)
- **역할:** 온체인 결제 처리
- **동작:** 토큰 전송, 결제 확인
- **트리거:** Order Agent로부터 결제 요청

### 4. Shipping Agent (배송 추적 에이전트)
- **역할:** 배송 상태 추적 및 알림
- **동작:** 물류 API 조회 → 상태 업데이트
- **트리거:** 결제 완료 후

### 5. Validator Agent (검증 에이전트)
- **역할:** 다른 에이전트들의 작업 결과를 독립적으로 검증
- **동작:** Validation Registry를 통한 제3자 검증
- **트리거:** 검증 요청 시

## 에이전트 간 통신 흐름

```
User
  │
  ▼
Order Agent ──────────────────────────────────────┐
  │                                                │
  ├──→ Price Agent                                 │
  │      └──→ 최적 가격 반환                        │
  │                                                │
  ├──→ Payment Agent                               │
  │      └──→ 결제 완료 확인                        │
  │                                                │
  ├──→ Shipping Agent                              │
  │      └──→ 배송 상태 업데이트                    │
  │                                                │
  └──→ Validator Agent ◄───────────────────────────┘
         └──→ 전체 작업 검증 결과
```

## 각 에이전트의 ERC-8004 등록 정보

각 에이전트는 다음을 포함하는 Registration File을 가진다:

```json
{
  "name": "Order Agent",
  "description": "Commerce order orchestration agent",
  "endpoints": {
    "a2a": "https://agent.example.com/a2a",
    "mcp": "https://agent.example.com/mcp"
  },
  "trustModels": ["reputation"],
  "capabilities": ["order-management", "orchestration"]
}
```

## 기술 스택

- **Runtime:** Node.js / TypeScript
- **스마트 컨트랙트 상호작용:** ethers.js + erc-8004-js SDK
- **에이전트 간 통신:** A2A 프로토콜
- **AI 모델 통합:** MCP (Model Context Protocol)
- **블록체인:** Sepolia 테스트넷 (개발), Ethereum Mainnet (프로덕션)
