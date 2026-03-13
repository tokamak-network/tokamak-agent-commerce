# 에이전트 작업 시각화 설계

## 목표

에이전트들이 수행한 일련의 작업을 시각적으로 확인할 수 있는 대시보드를 구축한다.

## 시각화 대상 데이터

### 온체인 이벤트 (ERC-8004 레지스트리)

| 이벤트 | 소스 | 시각화 |
|---|---|---|
| `Registered` | Identity Registry | 에이전트 노드 추가 |
| `URIUpdated` | Identity Registry | 에이전트 상태 변경 |
| `NewFeedback` | Reputation Registry | 에이전트 간 연결선 + 점수 |
| `FeedbackRevoked` | Reputation Registry | 연결선 제거 |
| `ValidationRequest` | Validation Registry | 검증 요청 화살표 |
| `ValidationResponse` | Validation Registry | 검증 결과 표시 |

### 오프체인 데이터 (A2A 통신 로그)

- 에이전트 간 메시지 교환 기록
- 각 작업의 시작/완료 시간
- 작업 성공/실패 상태
- 에이전트 응답 시간

## 시각화 컴포넌트

### 1. Agent Graph (에이전트 관계 그래프)

에이전트들을 노드로, 상호작용을 엣지로 표현하는 방향 그래프.

**도구 후보:**
- **React Flow** — 노드 기반 인터랙티브 그래프 (추천)
- **D3.js** — 커스텀 시각화
- **Cytoscape.js** — 그래프 분석 + 시각화

**표시 정보:**
- 노드: 에이전트 이름, 상태, 평판 점수
- 엣지: 통신 방향, 메시지 타입, 타임스탬프

### 2. Timeline View (타임라인 뷰)

시간축 기반으로 각 에이전트의 작업 진행 상태를 표시.

**도구 후보:**
- **vis-timeline** — 타임라인 시각화 라이브러리
- 커스텀 React 컴포넌트

**표시 정보:**
- 각 에이전트별 작업 바
- 작업 간 의존성 화살표
- 시작/완료 시점
- 성공/실패 컬러코딩

### 3. Transaction Log (트랜잭션 로그)

온체인 트랜잭션 목록을 테이블 형태로 표시.

**표시 정보:**
- 트랜잭션 해시 (블록 익스플로러 링크)
- 호출 함수
- 파라미터
- 가스 사용량
- 타임스탬프

### 4. Reputation Dashboard (평판 대시보드)

각 에이전트의 평판 점수를 차트로 표시.

**도구 후보:**
- **Recharts** — React 차트 라이브러리
- **Chart.js**

**표시 정보:**
- 에이전트별 피드백 점수 추이
- 태그별 점수 분포
- 검증 성공률

## 데이터 수집 방법

### 온체인 이벤트 수집

```typescript
// ethers.js로 이벤트 구독
const identityRegistry = new ethers.Contract(address, abi, provider);
identityRegistry.on("Registered", (agentId, owner, uri) => {
  // 에이전트 등록 이벤트 처리
});

const reputationRegistry = new ethers.Contract(address, abi, provider);
reputationRegistry.on("NewFeedback", (agentId, client, value, tag1, tag2) => {
  // 피드백 이벤트 처리
});
```

### 오프체인 로그 수집

각 에이전트가 A2A 통신 시 로그를 중앙 수집기로 전송:

```typescript
interface AgentLog {
  timestamp: number;
  fromAgent: string;
  toAgent: string;
  action: string;
  payload: any;
  status: "pending" | "success" | "failure";
  duration: number;
}
```

## 기술 스택

- **프론트엔드:** React + TypeScript
- **그래프 시각화:** React Flow
- **차트:** Recharts
- **타임라인:** 커스텀 컴포넌트 또는 vis-timeline
- **온체인 데이터:** ethers.js (이벤트 구독 + 히스토리 조회)
- **상태 관리:** Zustand 또는 React Query
