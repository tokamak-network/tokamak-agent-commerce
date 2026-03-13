#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

# Hardhat 노드 로그를 숨기고 에이전트 출력만 보여주는 데모 스크립트

HARDHAT_PID=""
cleanup() {
  if [ -n "$HARDHAT_PID" ]; then
    kill "$HARDHAT_PID" 2>/dev/null || true
    wait "$HARDHAT_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT

# 이미 실행 중인 노드 정리
lsof -ti:8545 2>/dev/null | xargs kill 2>/dev/null || true
sleep 1

# 1. 의존성 확인
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install --silent 2>/dev/null
fi

# 2. 컨트랙트 컴파일 (필요 시)
if [ ! -d "packages/contracts/artifacts" ]; then
  echo "Compiling contracts..."
  npm run build:contracts 2>/dev/null
fi

# 3. Hardhat 노드 시작 (로그 숨김)
npm run start:node > /dev/null 2>&1 &
HARDHAT_PID=$!

for i in $(seq 1 30); do
  curl -s -o /dev/null http://127.0.0.1:8545 && break
  if [ "$i" -eq 30 ]; then
    echo "Error: Hardhat node failed to start"
    exit 1
  fi
  sleep 1
done

# 4. 컨트랙트 배포 (로그 숨김)
npm run deploy:local > /dev/null 2>&1

# 5. 교육용 데모 실행
npm run run:demo 2>/dev/null
